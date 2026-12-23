import { Queue, Worker, type Job } from "bullmq";
import IORedis from "ioredis";
import { prisma } from "@/lib/db";
import { decryptSecret } from "@/lib/security/crypto";
import { publishToSocialPlatform } from "@/lib/platforms/publishers";
import type { SocialPlatformType } from "@/lib/platforms/schemas";

const connection = new IORedis(process.env.REDIS_URL ?? "redis://localhost:6379", {
  maxRetriesPerRequest: null,
});

export const PUBLISH_QUEUE_NAME = "pulse-desk-publish";

export const publishQueue = new Queue(PUBLISH_QUEUE_NAME, {
  connection,
  defaultJobOptions: {
    // Single-delivery guarantee: NEVER blindly retry ambiguous publish failures
    attempts: 1,
    removeOnComplete: 500,
    removeOnFail: 500,
  },
});

export interface PublishJobData {
  postVariantId: string;
}

/**
 * Enqueues a single post variant at its exact UTC scheduled timestamp.
 * Uses `jobId = variant.idempotencyKey` to guarantee single-delivery deduplication.
 */
export async function scheduleVariantPublishJob(postVariantId: string, idempotencyKey: string, scheduledAtUtc: Date) {
  const delayMs = Math.max(0, scheduledAtUtc.getTime() - Date.now());
  await publishQueue.add(
    "publish-variant",
    { postVariantId },
    {
      jobId: idempotencyKey,
      delay: delayMs,
    }
  );
}

/**
 * Always-warm BullMQ worker process (`npm run worker`).
 */
export function startPublishWorker() {
  const worker = new Worker<PublishJobData>(
    PUBLISH_QUEUE_NAME,
    async (job: Job<PublishJobData>) => {
      const variant = await prisma.postVariant.findUnique({
        where: { id: job.data.postVariantId },
        include: {
          socialAccount: true,
          post: true,
        },
      });

      if (!variant || !variant.socialAccount) {
        throw new Error(`Variant or connected SocialAccount missing for ${job.data.postVariantId}`);
      }

      // Guard: only publish explicitly APPROVED / QUEUED posts
      if (!["APPROVED", "QUEUED"].includes(variant.post.status)) {
        return { skipped: true, reason: `Post status is ${variant.post.status}` };
      }

      await prisma.postVariant.update({
        where: { id: variant.id },
        data: { publishStatus: "PUBLISHING" },
      });

      const accessToken = decryptSecret({
        ciphertext: variant.socialAccount.encryptedAccessToken,
        iv: variant.socialAccount.accessTokenIv,
        authTag: variant.socialAccount.accessTokenAuthTag,
      });

      const assets = variant.mediaAssetIds.length
        ? await prisma.mediaAsset.findMany({ where: { id: { in: variant.mediaAssetIds } } })
        : [];

      const result = await publishToSocialPlatform({
        platform: variant.platform as SocialPlatformType,
        accessToken,
        externalAccountId: variant.socialAccount.externalAccountId,
        caption: variant.caption,
        threadItems: Array.isArray(variant.threadItems) ? (variant.threadItems as string[]) : undefined,
        mediaUrls: assets.map((a) => a.publicUrl),
        platformOptions: variant.platformOptions,
        idempotencyKey: variant.idempotencyKey,
      });

      await prisma.postVariant.update({
        where: { id: variant.id },
        data: {
          publishStatus: result.status,
          externalPostId: result.externalPostId,
          externalPostUrl: result.externalPostUrl,
          errorMessage: result.errorMessage,
          publishedAtUtc: result.status === "PUBLISHED" ? new Date() : null,
        },
      });

      return result;
    },
    { connection, concurrency: 5 }
  );

  return worker;
}

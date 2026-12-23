import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { scheduleVariantPublishJob } from "@/lib/queue/publish-worker";

const WebhookPayloadSchema = z.object({
  channel: z.enum(["whatsapp", "telegram"]),
  postId: z.string().min(1),
  messageText: z.string().min(1),
});

/**
 * POST /api/v1/webhooks/approval
 * Two-way WhatsApp / Telegram approval handler:
 *  - Reply "APPROVE" -> approves & queues post immediately
 *  - Reply "REVISE: <feedback>" -> logs revision request for AI Studio regeneration
 */
export async function POST(req: NextRequest) {
  const json = await req.json().catch(() => null);
  const parsed = WebhookPayloadSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 });
  }

  const normalized = parsed.data.messageText.trim();
  const isApprove = /^approve\b/i.test(normalized);

  const post = await prisma.post.findUnique({
    where: { id: parsed.data.postId },
    include: { variants: true },
  });
  if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });

  if (isApprove) {
    await prisma.post.update({ where: { id: post.id }, data: { status: "APPROVED" } });
    await prisma.postApprovalEvent.create({
      data: { postId: post.id, channel: parsed.data.channel, decision: "approved", comment: normalized },
    });
    if (post.scheduledAtUtc) {
      for (const variant of post.variants) {
        await scheduleVariantPublishJob(variant.id, variant.idempotencyKey, post.scheduledAtUtc);
      }
    }
    return NextResponse.json({ action: "approved", postId: post.id });
  }

  await prisma.postApprovalEvent.create({
    data: {
      postId: post.id,
      channel: parsed.data.channel,
      decision: "revision_requested",
      comment: normalized,
    },
  });

  return NextResponse.json({
    action: "revision_requested",
    postId: post.id,
    feedback: normalized,
  });
}

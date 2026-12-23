import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import crypto from "crypto";

function getR2Client() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error("Cloudflare R2 credentials (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY) are not configured.");
  }

  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });
}

export function buildR2ObjectKey(workspaceId: string, filename: string): string {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  const unique = crypto.randomBytes(6).toString("hex");
  return `workspaces/${workspaceId}/media/${Date.now()}-${unique}-${safeName}`;
}

/**
 * Issues a direct presigned PUT URL for browser uploads (Caplocal outputs)
 * or external AI agents uploading large videos up to 5 GB.
 */
export async function createPresignedR2Upload(params: {
  workspaceId: string;
  filename: string;
  mimeType: string;
  expiresInSec?: number;
}) {
  const bucket = process.env.R2_BUCKET_NAME ?? "pulse-desk-media";
  const publicBase = (process.env.R2_PUBLIC_BASE_URL ?? "").replace(/\/$/, "");
  const r2Key = buildR2ObjectKey(params.workspaceId, params.filename);

  const client = getR2Client();
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: r2Key,
    ContentType: params.mimeType,
  });

  const uploadUrl = await getSignedUrl(client, command, {
    expiresIn: params.expiresInSec ?? 900,
  });

  return {
    r2Key,
    uploadUrl,
    publicUrl: publicBase ? `${publicBase}/${r2Key}` : `https://${bucket}.r2.dev/${r2Key}`,
    expiresInSec: params.expiresInSec ?? 900,
  };
}

/**
 * Fetches an externally generated image or video from a URL (e.g. from Claude/ChatGPT/Veo/Midjourney)
 * and persists it directly into Cloudflare R2.
 */
export async function ingestExternalMediaUrlToR2(params: {
  workspaceId: string;
  sourceUrl: string;
  filename: string;
  mimeType: string;
}) {
  const res = await fetch(params.sourceUrl);
  if (!res.ok) {
    throw new Error(`Failed to fetch external media URL (${res.status}): ${params.sourceUrl}`);
  }

  const arrayBuffer = await res.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const bucket = process.env.R2_BUCKET_NAME ?? "pulse-desk-media";
  const publicBase = (process.env.R2_PUBLIC_BASE_URL ?? "").replace(/\/$/, "");
  const r2Key = buildR2ObjectKey(params.workspaceId, params.filename);

  const client = getR2Client();
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: r2Key,
      Body: buffer,
      ContentType: params.mimeType,
    })
  );

  return {
    r2Key,
    sizeBytes: BigInt(buffer.byteLength),
    publicUrl: publicBase ? `${publicBase}/${r2Key}` : `https://${bucket}.r2.dev/${r2Key}`,
  };
}

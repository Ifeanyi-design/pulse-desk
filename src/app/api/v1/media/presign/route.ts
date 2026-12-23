import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createPresignedR2Upload } from "@/lib/storage/r2";

const PresignSchema = z.object({
  workspaceId: z.string().min(1),
  filename: z.string().min(1),
  mimeType: z.string().min(3),
});

/**
 * POST /api/v1/media/presign
 * Issues a direct Cloudflare R2 presigned PUT URL for Caplocal browser exports (up to 5 GB).
 */
export async function POST(req: NextRequest) {
  const json = await req.json().catch(() => null);
  const parsed = PresignSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid presign request", details: parsed.error.flatten() }, { status: 400 });
  }

  const presigned = await createPresignedR2Upload(parsed.data);
  return NextResponse.json(presigned);
}

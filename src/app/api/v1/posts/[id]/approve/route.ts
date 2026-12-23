import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { scheduleVariantPublishJob } from "@/lib/queue/publish-worker";

const ApprovalActionSchema = z.object({
  decision: z.enum(["approved", "rejected", "revision_requested"]),
  channel: z.enum(["web", "whatsapp", "telegram", "email", "magic_link"]).default("web"),
  comment: z.string().optional(),
  userId: z.string().optional(),
});

/**
 * POST /api/v1/posts/[id]/approve
 * Approves a post (from Web, WhatsApp, Telegram, or Client Magic Link) and enqueues single-delivery UTC jobs.
 */
export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const json = await req.json().catch(() => null);
  const parsed = ApprovalActionSchema.safeParse(json);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid approval payload", details: parsed.error.flatten() }, { status: 400 });
  }

  const post = await prisma.post.findUnique({
    where: { id },
    include: { variants: true },
  });

  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  const nextStatus = parsed.data.decision === "approved" ? "APPROVED" : "DRAFT";

  await prisma.$transaction([
    prisma.post.update({
      where: { id },
      data: { status: nextStatus },
    }),
    prisma.postApprovalEvent.create({
      data: {
        postId: id,
        userId: parsed.data.userId,
        channel: parsed.data.channel,
        decision: parsed.data.decision,
        comment: parsed.data.comment,
      },
    }),
  ]);

  if (nextStatus === "APPROVED" && post.scheduledAtUtc) {
    for (const variant of post.variants) {
      await scheduleVariantPublishJob(variant.id, variant.idempotencyKey, post.scheduledAtUtc);
    }
  }

  return NextResponse.json({ postId: id, status: nextStatus, queued: nextStatus === "APPROVED" });
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { decryptSecret } from "@/lib/security/crypto";
import { runEliteDraftPipeline, type ByokProviderConfig } from "@/lib/ai/agent-pipeline";
import { SocialPlatformEnum } from "@/lib/platforms/schemas";

const DraftRequestSchema = z.object({
  workspaceId: z.string().min(1),
  prompt: z.string().min(3),
  targetPlatforms: z.array(SocialPlatformEnum).min(1),
  providerOverride: z.enum(["OPENAI", "ANTHROPIC", "GOOGLE_GEMINI", "OPENROUTER"]).optional(),
});

/**
 * POST /api/v1/ai/draft
 * Executes the 3-stage BYOK-proof AI pipeline (Planner/Writer -> Critic Quality Gate -> Auto-Revision)
 * grounded in AGENT_INSTRUCTIONS.md + Workspace Brand Memory.
 */
export async function POST(req: NextRequest) {
  const json = await req.json().catch(() => null);
  const parsed = DraftRequestSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid draft request", details: parsed.error.flatten() }, { status: 400 });
  }

  const workspace = await prisma.workspace.findUnique({
    where: { id: parsed.data.workspaceId },
    include: {
      brandMemory: { orderBy: { priority: "desc" } },
      byokKeys: { where: { isActive: true } },
    },
  });

  if (!workspace) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  // Resolve BYOK key (encrypted in DB) or fallback to platform env key
  const chosenKey =
    workspace.byokKeys.find((k) => k.provider === parsed.data.providerOverride) ?? workspace.byokKeys[0];

  let providerConfig: ByokProviderConfig;
  if (chosenKey) {
    providerConfig = {
      provider: chosenKey.provider,
      apiKey: decryptSecret({
        ciphertext: chosenKey.encryptedKey,
        iv: chosenKey.keyIv,
        authTag: chosenKey.keyAuthTag,
      }),
      model: chosenKey.defaultModel ?? undefined,
    };
  } else if (process.env.OPENAI_API_KEY) {
    providerConfig = { provider: "OPENAI", apiKey: process.env.OPENAI_API_KEY };
  } else if (process.env.ANTHROPIC_API_KEY) {
    providerConfig = { provider: "ANTHROPIC", apiKey: process.env.ANTHROPIC_API_KEY };
  } else if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    providerConfig = { provider: "GOOGLE_GEMINI", apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY };
  } else {
    return NextResponse.json(
      { error: "No AI key configured. Add a BYOK key in Settings -> AI & Plan." },
      { status: 400 }
    );
  }

  const output = await runEliteDraftPipeline({
    prompt: parsed.data.prompt,
    targetPlatforms: parsed.data.targetPlatforms,
    providerConfig,
    brandContext: {
      workspaceName: workspace.name,
      timezoneIana: workspace.timezoneIana,
      minQualityScore: workspace.minQualityScore,
      defaultStructure: workspace.defaultStructure,
      businessSummary: workspace.businessSummary,
      targetAudience: workspace.targetAudience,
      coreTopics: workspace.coreTopics,
      voiceNotes: workspace.voiceNotes,
      memoryItems: workspace.brandMemory,
      topPerformingPosts: [],
    },
  });

  return NextResponse.json(output);
}

import { generateObject } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { z } from "zod";
import { compileAgentInstructions, type WorkspaceBrandContext } from "./instruction-compiler";
import { SocialPlatformEnum, type SocialPlatformType, validatePlatformOptions } from "@/lib/platforms/schemas";

export interface ByokProviderConfig {
  provider: "OPENAI" | "ANTHROPIC" | "GOOGLE_GEMINI" | "OPENROUTER";
  apiKey: string;
  model?: string;
}

function resolveLanguageModel(config: ByokProviderConfig) {
  switch (config.provider) {
    case "OPENAI": {
      const openai = createOpenAI({ apiKey: config.apiKey });
      return openai(config.model ?? "gpt-4.1");
    }
    case "ANTHROPIC": {
      const anthropic = createAnthropic({ apiKey: config.apiKey });
      return anthropic(config.model ?? "claude-sonnet-4-20250514");
    }
    case "GOOGLE_GEMINI": {
      const google = createGoogleGenerativeAI({ apiKey: config.apiKey });
      return google(config.model ?? "gemini-2.5-pro");
    }
    case "OPENROUTER": {
      const openrouter = createOpenAI({
        apiKey: config.apiKey,
        baseURL: "https://openrouter.ai/api/v1",
      });
      return openrouter(config.model ?? "anthropic/claude-sonnet-4");
    }
  }
}

const DraftCampaignSchema = z.object({
  title: z.string(),
  strategySummary: z.string(),
  variants: z.array(
    z.object({
      platform: SocialPlatformEnum,
      caption: z.string(),
      threadItems: z.array(z.string()).optional(),
      firstComment: z.string().optional(),
      platformOptions: z.record(z.string(), z.unknown()).default({}),
      suggestedVisualPrompt: z.string().optional(),
    })
  ),
});

const CriticEvaluationSchema = z.object({
  hookScore: z.number().min(0).max(30),
  brandVoiceScore: z.number().min(0).max(30),
  platformNativenessScore: z.number().min(0).max(20),
  valueClarityScore: z.number().min(0).max(20),
  totalScore: z.number().min(0).max(100),
  weaknesses: z.array(z.string()),
  revisionDirectives: z.string(),
});

/**
 * Multi-stage BYOK-proof AI pipeline:
 * Stage 1: Platform-native campaign generation grounded in compiled AGENT_INSTRUCTIONS.md + Brand Memory
 * Stage 2: Strict 0-100 Critic evaluation
 * Stage 3: Automatic single-pass revision if score < workspace.minQualityScore
 */
export async function runEliteDraftPipeline(params: {
  prompt: string;
  targetPlatforms: SocialPlatformType[];
  brandContext: WorkspaceBrandContext;
  providerConfig: ByokProviderConfig;
}) {
  const model = resolveLanguageModel(params.providerConfig);
  const systemInstructions = compileAgentInstructions(params.brandContext, params.targetPlatforms);

  // Stage 1: Generate platform-native campaign
  const firstPass = await generateObject({
    model,
    system: systemInstructions,
    schema: DraftCampaignSchema,
    prompt: [
      `Create a platform-native campaign for: ${params.targetPlatforms.join(", ")}.`,
      `User brief: ${params.prompt}`,
      "Populate platformOptions with native settings wherever helpful (e.g., LinkedIn firstComment or poll, X replySettings/autoPlugText, Instagram trialReel/shareToFeed, TikTok privacy/comment/duet settings).",
    ].join("\n\n"),
  });

  // Stage 2: Self-critique against Brand Memory & Quality Rubric
  const critique = await generateObject({
    model,
    system: systemInstructions,
    schema: CriticEvaluationSchema,
    prompt: `Critique this generated campaign ruthlessly against our Brand Memory, zero-cliche rules, hook preview cutoffs, and platform nativeness:\n\n${JSON.stringify(
      firstPass.object,
      null,
      2
    )}`,
  });

  let finalCampaign = firstPass.object;
  let finalCritique = critique.object;

  // Stage 3: Auto-revise if below quality gate
  if (critique.object.totalScore < params.brandContext.minQualityScore) {
    const revised = await generateObject({
      model,
      system: systemInstructions,
      schema: DraftCampaignSchema,
      prompt: [
        `The previous draft scored ${critique.object.totalScore}/100 (minimum required: ${params.brandContext.minQualityScore}/100).`,
        `Weaknesses: ${critique.object.weaknesses.join("; ")}`,
        `Directives: ${critique.object.revisionDirectives}`,
        `Rewrite the campaign cleanly while preserving the user's intent:\n\n${JSON.stringify(firstPass.object, null, 2)}`,
      ].join("\n\n"),
    });

    finalCampaign = revised.object;
    const reCritique = await generateObject({
      model,
      system: systemInstructions,
      schema: CriticEvaluationSchema,
      prompt: `Re-score this revised campaign:\n\n${JSON.stringify(finalCampaign, null, 2)}`,
    });
    finalCritique = reCritique.object;
  }

  // Strictly validate every variant's native platformOptions via Zod
  const validatedVariants = finalCampaign.variants.map((v) => ({
    ...v,
    platformOptions: validatePlatformOptions(v.platform, v.platformOptions),
  }));

  return {
    title: finalCampaign.title,
    strategySummary: finalCampaign.strategySummary,
    variants: validatedVariants,
    qualityScore: finalCritique.totalScore,
    criticFeedback: finalCritique,
  };
}

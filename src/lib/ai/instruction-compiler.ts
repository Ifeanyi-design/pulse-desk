import fs from "fs";
import path from "path";
import { PLATFORM_SPECS, type SocialPlatformType } from "@/lib/platforms/schemas";

export interface WorkspaceBrandContext {
  workspaceName: string;
  timezoneIana: string;
  minQualityScore: number;
  defaultStructure: string;
  businessSummary?: string | null;
  targetAudience?: string | null;
  coreTopics: string[];
  voiceNotes?: string | null;
  memoryItems: Array<{ category: string; content: string; priority: number }>;
  topPerformingPosts: Array<{ platform: SocialPlatformType; caption: string; engagementRate: number }>;
}

/**
 * Compiles the full BYOK-proof system instruction bundle for both:
 *  - Internal AI Studio runs (OpenAI / Claude / Gemini / OpenRouter)
 *  - External MCP agents via the `workspace://instructions` resource
 */
export function compileAgentInstructions(
  ctx: WorkspaceBrandContext,
  targetPlatforms: SocialPlatformType[]
): string {
  const manualPath = path.join(process.cwd(), "docs", "AGENT_INSTRUCTIONS.md");
  const baseManual = fs.existsSync(manualPath)
    ? fs.readFileSync(manualPath, "utf8")
    : "# Pulse Desk AI Agent Operating Manual";

  const sortedMemory = [...ctx.memoryItems].sort((a, b) => b.priority - a.priority);
  const memorySection =
    sortedMemory.length > 0
      ? sortedMemory.map((m) => `- **[${m.category}]** ${m.content}`).join("\n")
      : "- No custom Brand Memory rules pinned yet. Follow workspace voice notes closely.";

  const winnersSection =
    ctx.topPerformingPosts.length > 0
      ? ctx.topPerformingPosts
          .slice(0, 5)
          .map(
            (p, idx) =>
              `${idx + 1}. **${p.platform}** (${p.engagementRate.toFixed(1)}% ER): "${p.caption.slice(0, 240)}"`
          )
          .join("\n")
      : "- No published performance baselines yet.";

  const platformContracts = targetPlatforms
    .map((platform) => {
      const spec = PLATFORM_SPECS[platform];
      return `- **${spec.label} (${platform})**: Max ${spec.maxChars} chars | Hook preview cutoff: ${spec.hookPreviewChars} chars | Max media items: ${spec.maxMediaItems} | Max video: ${spec.maxVideoSizeMb} MB`;
    })
    .join("\n");

  return [
    baseManual,
    "\n---\n## 5. Active Workspace Runtime Context",
    `- **Workspace:** ${ctx.workspaceName}`,
    `- **Timezone (IANA):** ${ctx.timezoneIana}`,
    `- **Minimum Quality Gate:** ${ctx.minQualityScore}/100`,
    `- **Default Post Structure:** ${ctx.defaultStructure}`,
    ctx.businessSummary ? `- **What We Build / Offer:** ${ctx.businessSummary}` : null,
    ctx.targetAudience ? `- **Target Audience:** ${ctx.targetAudience}` : null,
    ctx.coreTopics.length ? `- **Core Topics:** ${ctx.coreTopics.join(", ")}` : null,
    ctx.voiceNotes ? `- **Voice Notes:** ${ctx.voiceNotes}` : null,
    "\n### Pinned Brand Memory",
    memorySection,
    "\n### Top-Performing Historical Posts (Style & Hook Benchmarks)",
    winnersSection,
    "\n### Target Platform Contracts for This Run",
    platformContracts || "- All connected platforms enabled.",
  ]
    .filter(Boolean)
    .join("\n");
}

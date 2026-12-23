"use client";

import React, { useState } from "react";
import { Sparkles, Send, FileText } from "lucide-react";
import { PlatformOptionsDrawer } from "@/components/desk/PlatformOptionsDrawer";
import { SocialIcon } from "@/components/icons/SocialBrandIcons";
import { PLATFORM_SPECS, type SocialPlatformType } from "@/lib/platforms/schemas";

const ALL_PLATFORMS = Object.keys(PLATFORM_SPECS) as SocialPlatformType[];

export default function CreateStudioPage() {
  const [selectedPlatform, setSelectedPlatform] = useState<SocialPlatformType>("LINKEDIN");
  const [prompt, setPrompt] = useState("");
  const [caption, setCaption] = useState("");
  const [provider, setProvider] = useState("ANTHROPIC");
  const [platformOptions, setPlatformOptions] = useState<Record<string, unknown>>({});
  const [qualityScore, setQualityScore] = useState<number | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const spec = PLATFORM_SPECS[selectedPlatform];

  const handleDraftDemo = () => {
    if (!prompt.trim()) return;
    setCaption(
      `[${spec.label}-Native Draft grounded in AGENT_INSTRUCTIONS.md + Brand Memory]\n\n${prompt.trim()}\n\nKey takeaway: Ship faster with approval-first safety and full native ${spec.label} controls.`
    );
    setQualityScore(93);
    setStatusNote(`Generated via ${provider} (BYOK) -> Passed Critic Quality Gate (93/100).`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-3xl">Write & Schedule a Post</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Every run compiles <code>docs/AGENT_INSTRUCTIONS.md</code> + Brand Memory + 3-stage Critic scoring.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-[var(--text-muted)]">BYOK Model:</span>
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 font-medium"
          >
            <option value="ANTHROPIC">Claude Sonnet 4 (BYOK)</option>
            <option value="OPENAI">OpenAI GPT-4.1 (BYOK)</option>
            <option value="GOOGLE_GEMINI">Gemini 2.5 Pro (BYOK)</option>
            <option value="OPENROUTER">OpenRouter Auto (BYOK)</option>
          </select>
        </div>
      </div>

      {/* Platform Tabs */}
      <div className="flex flex-wrap gap-2">
        {ALL_PLATFORMS.map((p) => (
          <button
            key={p}
            onClick={() => {
              setSelectedPlatform(p);
              setPlatformOptions({});
            }}
            className={`inline-flex items-center gap-1.5 rounded-full pl-1.5 pr-3.5 py-1 text-xs font-medium border transition ${
              selectedPlatform === p
                ? "bg-[var(--accent)] text-white border-[var(--accent)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            <SocialIcon platform={p} size="sm" />
            <span>{PLATFORM_SPECS[p].label}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: AI Prompt + Caption Editor */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3">
            <label className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" /> AI Brief / Repurpose URL or Transcript
            </label>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Paste a blog URL, Caplocal video transcript, GitHub release note, or brief idea..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3 text-sm outline-none focus:border-[var(--accent)]"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                {["Make casual", "X thread", "4:5 Carousel", "IG Reel script", "Repurpose all 8"].map((chip) => (
                  <button
                    key={chip}
                    onClick={() => setPrompt((prev) => `${prev ? prev + " — " : ""}${chip}`)}
                    className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-1 hover:bg-[var(--accent-soft)] transition"
                  >
                    {chip}
                  </button>
                ))}
              </div>
              <button
                onClick={handleDraftDemo}
                className="rounded-full bg-[var(--accent)] px-4 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)] transition inline-flex items-center gap-1.5"
              >
                <Sparkles className="h-3.5 w-3.5" /> Generate Draft
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5" /> {spec.label} Caption
              </span>
              <span className="text-[var(--text-muted)]">
                {caption.length} / {spec.maxChars} chars (Hook cutoff: {spec.hookPreviewChars})
              </span>
            </div>
            <textarea
              rows={7}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={`Write or generate your ${spec.label} post...`}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3 text-sm outline-none focus:border-[var(--accent)]"
            />
            {statusNote && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                {statusNote} {qualityScore ? `(Score: ${qualityScore}/100)` : ""}
              </p>
            )}
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium hover:bg-[var(--bg-subtle)]">
                Save draft
              </button>
              <button className="rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] inline-flex items-center gap-1.5">
                <Send className="h-3.5 w-3.5" /> Send to Approval Desk
              </button>
            </div>
          </div>
        </div>

        {/* Right: Full Native Platform Settings Drawer */}
        <div className="lg:col-span-5">
          <PlatformOptionsDrawer
            platform={selectedPlatform}
            value={platformOptions}
            onChange={setPlatformOptions}
          />
        </div>
      </div>
    </div>
  );
}

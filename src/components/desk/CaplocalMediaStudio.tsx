"use client";

import React, { useState } from "react";
import { Film, Scissors, Shield, Mic, Subtitles, UploadCloud, CheckCircle2 } from "lucide-react";
import { SAFE_ZONE_SPECS } from "@/lib/caplocal/safe-zones";
import { SOCIAL_PLATFORM_SPECS, type SocialPlatformId } from "@/lib/caplocal/social-optimizer";

const TOOLS = [
  { id: "optimize", label: "Social Optimizer", icon: Film, desc: "Resize & compress locally for 9:16 Reels, TikTok, Shorts, or 4:5 LinkedIn" },
  { id: "safezone", label: "Safe-Zone Checker", icon: Shield, desc: "Preview TikTok, IG Reels & YouTube Shorts UI overlays before posting" },
  { id: "captions", label: "Whisper Captions", icon: Subtitles, desc: "In-browser Whisper transcription + animated Hormozi captions + auto-emoji" },
  { id: "voiceover", label: "Kokoro AI Voiceover", icon: Mic, desc: "Generate & mix crisp local AI voiceovers right in your browser" },
  { id: "trim", label: "Trim & Audio Extract", icon: Scissors, desc: "Cut dead air or extract MP3 audio to feed straight into AI Post Studio" },
] as const;

export function CaplocalMediaStudio() {
  const [activeTool, setActiveTool] = useState<(typeof TOOLS)[number]["id"]>("optimize");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const platformIds = Object.keys(SOCIAL_PLATFORM_SPECS) as SocialPlatformId[];
  const safeZoneIds = Object.keys(SAFE_ZONE_SPECS);
  const [selectedPreset, setSelectedPreset] = useState<SocialPlatformId>(platformIds[0] ?? "tiktok");
  const [safePlatform, setSafePlatform] = useState<string>(safeZoneIds[0] ?? "tiktok");
  const [status, setStatus] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {TOOLS.map((t) => {
          const Icon = t.icon;
          const active = activeTool === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTool(t.id)}
              className={`rounded-2xl border p-3.5 text-left transition ${
                active
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)]"
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? "text-[var(--accent)]" : "text-[var(--text-muted)]"}`} />
              <div className="mt-2 text-xs font-semibold">{t.label}</div>
              <div className="mt-0.5 text-[11px] text-[var(--text-muted)] line-clamp-2">{t.desc}</div>
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4">
          <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border-subtle)] bg-[var(--bg-page)] p-8 text-center cursor-pointer hover:border-[var(--accent)] transition">
            <UploadCloud className="h-8 w-8 text-[var(--accent)]" />
            <span className="mt-2 text-sm font-medium">
              {selectedFile ? selectedFile.name : "Drop MP4, MOV, WebM, PNG, or JPG (up to 5 GB via R2)"}
            </span>
            <span className="mt-1 text-xs text-[var(--text-muted)]">
              Processed 100% locally via Caplocal (Mediabunny WebCodecs · Whisper · Kokoro TTS)
            </span>
            <input
              type="file"
              accept="video/*,image/*,audio/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                setSelectedFile(file);
                if (file) setStatus(`Loaded ${file.name} (${(file.size / (1024 * 1024)).toFixed(2)} MB) locally.`);
              }}
            />
          </label>

          {activeTool === "optimize" && (
            <div className="flex flex-wrap gap-2">
              {platformIds.map((preset) => (
                <button
                  key={preset}
                  onClick={() => setSelectedPreset(preset)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition ${
                    selectedPreset === preset
                      ? "bg-[var(--accent)] text-white border-[var(--accent)]"
                      : "border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  {SOCIAL_PLATFORM_SPECS[preset]?.label ?? preset}
                </button>
              ))}
            </div>
          )}

          {activeTool === "safezone" && (
            <div className="flex flex-wrap gap-2">
              {safeZoneIds.map((p) => (
                <button
                  key={p}
                  onClick={() => setSafePlatform(p)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition ${
                    safePlatform === p
                      ? "bg-[var(--accent)] text-white border-[var(--accent)]"
                      : "border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  {p.toUpperCase()} Safe Zones
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={() =>
                setStatus(
                  selectedFile
                    ? `Ready to export ${selectedFile.name} via Caplocal (${activeTool}) and upload to Cloudflare R2.`
                    : "Select a video or image first to run Caplocal processing."
                )
              }
              className="rounded-full bg-[var(--accent)] px-5 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] transition"
            >
              Process locally & Save to Media Library
            </button>
            <button
              onClick={() =>
                setStatus("Audio extraction + Whisper transcription queued -> will auto-open in AI Studio.")
              }
              className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium hover:bg-[var(--bg-subtle)] transition"
            >
              Transcribe & Draft Posts with AI
            </button>
          </div>

          {status && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" /> {status}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 flex flex-col items-center justify-center rounded-2xl bg-[var(--bg-page)] border border-[var(--border-subtle)] p-5">
          <div className="relative w-44 aspect-[9/16] rounded-2xl bg-zinc-900 border border-zinc-700 overflow-hidden flex items-center justify-center text-zinc-400 text-xs">
            <div className="absolute inset-x-0 top-0 h-10 bg-red-500/20 border-b border-dashed border-red-400/60 flex items-center justify-center text-[10px] text-red-200">
              Top UI Unsafe Zone
            </div>
            <div className="absolute right-0 top-24 bottom-24 w-10 bg-amber-500/20 border-l border-dashed border-amber-400/60 flex items-center justify-center text-[9px] text-amber-200 [writing-mode:vertical-rl]">
              Icons
            </div>
            <div className="px-4 text-center">
              <p className="font-medium text-white text-xs">Safe Caption Area</p>
              <p className="text-[10px] text-zinc-400 mt-1">{safePlatform.toUpperCase()} · 9:16</p>
            </div>
            <div className="absolute inset-x-0 bottom-0 h-16 bg-red-500/20 border-t border-dashed border-red-400/60 flex items-center justify-center text-[10px] text-red-200">
              Caption / CTA Unsafe Zone
            </div>
          </div>
          <p className="mt-3 text-[11px] text-[var(--text-muted)] text-center">
            Powered by <code>src/lib/caplocal/safe-zones.ts</code> & <code>social-optimizer.ts</code>
          </p>
        </div>
      </div>
    </div>
  );
}

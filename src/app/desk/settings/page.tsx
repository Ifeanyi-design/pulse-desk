"use client";

import React, { useState } from "react";
import { McpAgentPairingPanel } from "@/components/desk/McpAgentPairingPanel";
import { SocialIcon } from "@/components/icons/SocialBrandIcons";
import { PLATFORM_SPECS, type SocialPlatformType } from "@/lib/platforms/schemas";

const TABS = [
  { id: "mcp", label: "Connect Claude / ChatGPT" },
  { id: "memory", label: "Your Brand Voice" },
  { id: "connections", label: "Social Accounts (8)" },
  { id: "autonomy", label: "Auto-Publish Rules" },
  { id: "byok", label: "Your AI Keys & Plan" },
  { id: "themes", label: "Themes & Colors" },
] as const;

const ACCENTS = [
  { id: "ocean-teal", label: "Ocean Teal", swatch: "#0f766e" },
  { id: "cobalt-blue", label: "Cobalt Blue", swatch: "#2563eb" },
  { id: "cool-indigo", label: "Cool Indigo", swatch: "#4f46e5" },
  { id: "deep-emerald", label: "Deep Emerald", swatch: "#059669" },
  { id: "graphite-slate", label: "Graphite Slate", swatch: "#1e293b" },
];

export default function SettingsPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("mcp");
  const [autonomy, setAutonomy] = useState(0);
  const [minScore, setMinScore] = useState(85);
  const [accent, setAccent] = useState("ocean-teal");

  const applyAccent = (id: string) => {
    setAccent(id);
    if (id === "ocean-teal") {
      document.documentElement.removeAttribute("data-accent");
    } else {
      document.documentElement.setAttribute("data-accent", id);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif-display text-3xl">Workspace Settings</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Manage external MCP agents, Brand Memory, 8-platform OAuth, graduated autonomy, BYOK keys, and appearance.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              tab === t.id
                ? "bg-[var(--accent)] text-white"
                : "bg-[var(--bg-card)] border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "mcp" && <McpAgentPairingPanel />}

      {tab === "memory" && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-4">
          <h2 className="text-lg font-semibold">Brand Memory & Compiled Agent Instructions</h2>
          <p className="text-sm text-[var(--text-muted)]">
            Pinned rules are embedded into <code>pgvector</code> and injected into every internal BYOK run and external MCP session via <code>workspace://instructions</code>.
          </p>
          <div className="space-y-2 text-sm">
            {[
              { cat: "Voice & Tone", rule: "Direct & concise. Real numbers and build-in-public specifics, zero corporate fluff." },
              { cat: "Forbidden Words", rule: "Never use 'delve', 'game-changer', 'unleash', or 'in today's fast-paced world'." },
              { cat: "Distribution", rule: "Always put external links in LinkedIn firstComment or X autoPlugText." },
            ].map((m, i) => (
              <div key={i} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5">
                <span className="text-xs font-semibold text-[var(--accent)]">{m.cat}</span>
                <p className="mt-1 text-sm">{m.rule}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "connections" && (
        <div className="grid gap-4 sm:grid-cols-2">
          {(Object.keys(PLATFORM_SPECS) as SocialPlatformType[]).map((p) => (
            <div key={p} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <SocialIcon platform={p} size="lg" />
                <div className="min-w-0">
                  <p className="font-semibold text-sm truncate">{PLATFORM_SPECS[p].label}</p>
                  <p className="text-xs text-[var(--text-muted)] truncate">
                    Official OAuth 2.0 · Max {PLATFORM_SPECS[p].maxChars} chars
                  </p>
                </div>
              </div>
              <button className="rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)]">
                Connect
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === "autonomy" && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-5 max-w-2xl">
          <div>
            <div className="flex justify-between text-sm font-medium">
              <span>Autonomous Publishing Slider</span>
              <span>{autonomy}% autonomous / {100 - autonomy}% manual review</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={10}
              value={autonomy}
              onChange={(e) => setAutonomy(Number(e.target.value))}
              className="mt-2 w-full accent-[var(--accent)]"
            />
          </div>
          <div>
            <div className="flex justify-between text-sm font-medium">
              <span>Minimum AI Critic Quality Gate</span>
              <span>{minScore} / 100</span>
            </div>
            <input
              type="range"
              min={60}
              max={95}
              step={5}
              value={minScore}
              onChange={(e) => setMinScore(Number(e.target.value))}
              className="mt-2 w-full accent-[var(--accent)]"
            />
          </div>
        </div>
      )}

      {tab === "byok" && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-4 max-w-2xl">
          <h2 className="text-lg font-semibold">Bring Your Own AI Key (AES-256-GCM Encrypted)</h2>
          <p className="text-sm text-[var(--text-muted)]">
            Connect OpenAI, Anthropic Claude, Google Gemini, or OpenRouter. Every provider receives the full compiled <code>AGENT_INSTRUCTIONS.md</code> and 3-stage Critic pipeline.
          </p>
          {["OpenAI (GPT-4.1)", "Anthropic (Claude Sonnet 4)", "Google Gemini (2.5 Pro)", "OpenRouter"].map((provider) => (
            <div key={provider} className="flex items-center gap-3">
              <span className="w-48 text-xs font-medium">{provider}</span>
              <input
                type="password"
                placeholder="Paste API key..."
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-1.5 text-xs"
              />
              <button className="rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-xs font-medium text-white">
                Save
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === "themes" && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-4 max-w-xl">
          <h2 className="text-lg font-semibold">Accent Color Themes</h2>
          <div className="flex flex-wrap gap-3">
            {ACCENTS.map((a) => (
              <button
                key={a.id}
                onClick={() => applyAccent(a.id)}
                className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium ${
                  accent === a.id ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border-subtle)]"
                }`}
              >
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: a.swatch }} />
                {a.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

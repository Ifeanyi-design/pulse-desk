"use client";

import React, { useState } from "react";
import Link from "next/link";
import { SocialIcon } from "@/components/icons/SocialBrandIcons";
import { PwaInstallButton } from "@/components/pwa/PwaInstallButton";
import {
  Check,
  CheckCircle2,
  Cpu,
  Film,
  KeyRound,
  Layers,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  ArrowRight,
  Clock,
  Globe,
  Sliders,
} from "lucide-react";

const CHANNELS = [
  { name: "LinkedIn", limit: "3,000 chars", extras: "PDF Carousels · Polls · 1st Comment", status: "Ready" },
  { name: "X (Twitter)", limit: "280 chars", extras: "Threads · Reply Controls · Auto-Plug", status: "Ready" },
  { name: "Instagram", limit: "2,200 chars", extras: "Reels · Trial Reels · 20-Item Carousels", status: "Ready" },
  { name: "TikTok", limit: "2,200 chars", extras: "Direct Post · Privacy · Duet/Stitch/Ads", status: "Ready" },
  { name: "Facebook Page", limit: "63,206 chars", extras: "Feed · Reels · Targeting · 1st Comment", status: "Ready" },
  { name: "Threads", limit: "500 chars", extras: "Topic Tags · Reply Control · Chains", status: "Ready" },
  { name: "YouTube Shorts", limit: "5,000 chars", extras: "Title · Tags · Visibility · Kids Flag", status: "Ready" },
  { name: "Bluesky", limit: "300 chars", extras: "Threads · Threadgate · Content Labels", status: "Ready" },
];

export default function HomePage() {
  const [dark, setDark] = useState(false);
  const [heroApproved, setHeroApproved] = useState(false);
  const [billing, setBilling] = useState<"monthly" | "yearly">("yearly");
  const [currency, setCurrency] = useState<"NGN" | "USD">("USD");

  const toggleTheme = () => {
    setDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  };

  const price = (usdMonthly: number) => {
    const val = billing === "yearly" ? usdMonthly * 0.8 : usdMonthly;
    if (currency === "NGN") {
      const ngn = Math.round(val * 1500);
      return `₦${ngn.toLocaleString()}`;
    }
    return `$${Number.isInteger(val) ? val : val.toFixed(0)}`;
  };

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)]">
      {/* Sticky Floating Pill Header (Upgraded Outpost Aesthetic) */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-page)]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-white font-semibold text-sm">
              P
            </span>
            <span className="font-semibold tracking-tight text-base">Pulse Desk</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1 text-sm shadow-xs">
            <a href="#preview" className="rounded-full px-3.5 py-1 hover:bg-[var(--bg-subtle)] transition">Product</a>
            <a href="#channels" className="rounded-full px-3.5 py-1 hover:bg-[var(--bg-subtle)] transition">Channels</a>
            <a href="#mcp" className="rounded-full px-3.5 py-1 hover:bg-[var(--bg-subtle)] transition">MCP & Agents</a>
            <a href="#pricing" className="rounded-full px-3.5 py-1 hover:bg-[var(--bg-subtle)] transition">Pricing</a>
          </nav>

          <div className="flex items-center gap-2">
            <PwaInstallButton variant="pill" className="hidden sm:inline-flex" />
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              href="/desk"
              className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-hover)] transition flex items-center gap-1.5"
            >
              Open workspace <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-6 pt-16 pb-20">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-1 text-xs font-medium text-[var(--text-muted)] mb-6">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
            You Approve Every Post · Built-in Video Editor · Works with Claude & ChatGPT
          </div>
          <h1 className="font-serif-display text-5xl sm:text-6xl md:text-7xl leading-[1.03] tracking-tight">
            Plan, edit, and schedule every social post in one calm desk.
          </h1>
          <p className="mt-5 text-base sm:text-lg text-[var(--text-muted)] max-w-2xl mx-auto">
            Draft platform-native campaigns with BYOK-proof AI, edit & caption videos locally in your browser with Caplocal, pair Claude or ChatGPT via a one-time MCP key, and publish with every native social setting intact.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/desk"
              className="rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-medium text-white hover:bg-[var(--accent-hover)] transition shadow-sm"
            >
              Launch Pulse Desk
            </Link>
            <Link
              href="/desk/create"
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-5 py-3 text-sm font-medium hover:bg-[var(--bg-subtle)] transition"
            >
              Write a Post with AI
            </Link>
            <PwaInstallButton variant="hero" />
          </div>
        </div>

        {/* Interactive Dot-Grid Studio Preview */}
        <div className="mt-14 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 sm:p-8 dot-grid shadow-sm">
          <div className="grid gap-6 lg:grid-cols-12 items-start">
            <div className="lg:col-span-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    <Sparkles className="h-3 w-3" /> Quality Score 94/100
                  </span>
                  <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs text-[var(--text-muted)]">
                    Thu 14:00 UTC · Africa/Lagos
                  </span>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    heroApproved
                      ? "bg-emerald-600 text-white"
                      : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  {heroApproved ? "Approved & queued" : "Waiting for approval"}
                </span>
              </div>

              <h3 className="mt-4 font-semibold text-base">
                Why we moved video compression into the browser before publishing
              </h3>
              <p className="mt-2 text-sm text-[var(--text-muted)] leading-relaxed">
                Most social schedulers choke on 4 MB uploads or crush Reel quality server-side. With Caplocal inside Pulse Desk, our 9:16 clips trim, resize, burn animated subtitles, and check TikTok safe zones locally in seconds—then stream straight to R2.
              </p>

              <div className="mt-4 flex flex-wrap gap-2 text-xs text-[var(--text-muted)]">
                <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-1">LinkedIn · 1st Comment Enabled</span>
                <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-1">IG Reels · Trial Reel ON</span>
                <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-1">TikTok · Public · Duet ON</span>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--border-subtle)]">
                <span className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                  <KeyRound className="h-3.5 w-3.5" /> Drafted via Claude MCP · Pair Token `pdtok_4f8a`
                </span>
                <button
                  onClick={() => setHeroApproved((v) => !v)}
                  className={`rounded-full px-4 py-2 text-xs font-medium transition ${
                    heroApproved
                      ? "border border-emerald-600 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10"
                      : "bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]"
                  }`}
                >
                  {heroApproved ? "✓ Undo approval" : "Approve & schedule"}
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-xs">
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent)]">
                  <Film className="h-4 w-4" /> Embedded Caplocal Media Engine
                </div>
                <p className="mt-2 text-sm font-medium">Local WebCodecs + Whisper + Kokoro TTS</p>
                <p className="mt-1 text-xs text-[var(--text-muted)] leading-relaxed">
                  Compress, trim, resize (`9:16`, `4:5`, `1:1`, `16:9`), inspect TikTok/Reels safe zones, generate AI voiceovers, and transcribe clips directly in-browser before uploading up to 5 GB to R2.
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-xs">
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent)]">
                  <Cpu className="h-4 w-4" /> BYOK-Proof AI Agent Compiler
                </div>
                <p className="mt-2 text-sm font-medium">AGENT_INSTRUCTIONS.md + 3-Stage Critic</p>
                <p className="mt-1 text-xs text-[var(--text-muted)] leading-relaxed">
                  Bring OpenAI, Claude, Gemini, or OpenRouter keys. Every run compiles your Brand Memory + winning posts, scores drafts 0–100, and auto-revises before you ever review.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8-Platform Native Channels */}
      <section id="channels" className="mx-auto max-w-6xl px-6 py-16 border-t border-[var(--border-subtle)]">
        <div className="max-w-2xl">
          <span className="text-xs font-medium uppercase tracking-wider text-[var(--accent)]">Full Native Parity</span>
          <h2 className="mt-2 font-serif-display text-4xl">Every native posting control, zero dumbed-down boxes.</h2>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Shared Zod schemas power both the composer’s Platform Settings Drawer and external MCP agents—so polls, threads, Trial Reels, first comments, and TikTok disclosures always work.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CHANNELS.map((ch) => (
            <div key={ch.name} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm">{ch.name}</span>
                <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                  {ch.status}
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--text-muted)]">{ch.limit}</p>
              <p className="mt-3 text-xs text-[var(--text-primary)]/85">{ch.extras}</p>
            </div>
          ))}
        </div>
      </section>

      {/* External MCP Section */}
      <section id="mcp" className="mx-auto max-w-6xl px-6 py-16 border-t border-[var(--border-subtle)]">
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 grid gap-8 lg:grid-cols-2 items-center">
          <div>
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--accent)]">
              Remote MCP Server (2026-07-28 Streamable HTTP)
            </span>
            <h2 className="mt-2 font-serif-display text-4xl">
              Pair Claude or ChatGPT once. Let them create, upload & schedule safely.
            </h2>
            <ul className="mt-5 space-y-3 text-sm text-[var(--text-muted)]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[var(--accent)] mt-0.5 shrink-0" />
                <span><strong>One-Time Pair Key:</strong> Generate a 10-minute single-use `pdpair_...` key that burns immediately on pairing.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[var(--accent)] mt-0.5 shrink-0" />
                <span><strong>Flexible Expiry:</strong> Choose 7d, 30d, 90d, a custom date, or <strong>Never expire</strong>—with instant one-click revoke.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[var(--accent)] mt-0.5 shrink-0" />
                <span><strong>External Media Storage & Scheduling:</strong> Agents generate images/videos externally, upload straight to your R2 Media Library, and either store them or attach & schedule with full native options.</span>
              </li>
            </ul>
          </div>
          <div className="rounded-2xl bg-zinc-950 text-zinc-100 p-5 font-mono text-xs overflow-x-auto leading-relaxed">
            <div className="text-zinc-400 mb-2">// 1. Pair with One-Time Key -&gt; Receive Scoped Token</div>
            <pre>{`POST /api/v1/agents/pair
{
  "pairKey": "pdpair_9xK2mQ...",
  "agentName": "Claude Desktop",
  "expiryPreset": "never",
  "approvalPolicy": "ALWAYS_APPROVAL_QUEUE"
}

// 2. Connect Claude / ChatGPT to Remote MCP
URL: https://app.pulsedesk.io/api/mcp
Authorization: Bearer pdtok_4f8a...`}</pre>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="mx-auto max-w-6xl px-6 py-16 border-t border-[var(--border-subtle)]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--accent)]">Transparent Pricing</span>
            <h2 className="mt-2 font-serif-display text-4xl">Simple plans in USD or NGN. BYOK on every tier.</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 text-xs">
              <button
                onClick={() => setBilling("monthly")}
                className={`rounded-full px-3 py-1 ${billing === "monthly" ? "bg-[var(--accent)] text-white" : ""}`}
              >
                Monthly
              </button>
              <button
                onClick={() => setBilling("yearly")}
                className={`rounded-full px-3 py-1 ${billing === "yearly" ? "bg-[var(--accent)] text-white" : ""}`}
              >
                Yearly (Save 20%)
              </button>
            </div>
            <div className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 text-xs">
              <button
                onClick={() => setCurrency("USD")}
                className={`rounded-full px-3 py-1 ${currency === "USD" ? "bg-[var(--accent)] text-white" : ""}`}
              >
                USD ($)
              </button>
              <button
                onClick={() => setCurrency("NGN")}
                className={`rounded-full px-3 py-1 ${currency === "NGN" ? "bg-[var(--accent)] text-white" : ""}`}
              >
                NGN (₦)
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-4">
          {[
            { name: "Free", usd: 0, desc: "Solo builders getting started", features: ["2 social channels", "BYOK AI keys included", "Caplocal local video studio", "1 paired MCP agent"] },
            { name: "Professional", usd: 9, popular: true, desc: "Founders & active creators", features: ["All 8 social channels", "WhatsApp & Telegram approvals", "5 paired MCP agents", "50 GB Cloudflare R2 storage"] },
            { name: "Business", usd: 24, desc: "Teams & multi-brand agencies", features: ["Unlimited brands & seats", "Client magic-link approvals", "Closed-loop social analytics", "250 GB R2 + Priority workers"] },
            { name: "Enterprise", usd: -1, desc: "Custom SLAs & invoicing", features: ["Dedicated publishing workers", "SSO / SAML & audit exports", "Custom R2 / S3 bucket BYOS", "Wire & NGN/USD invoicing"] },
          ].map((plan) => (
            <div
              key={plan.name}
              className={`rounded-2xl border p-5 flex flex-col justify-between bg-[var(--bg-card)] ${
                plan.popular ? "border-[var(--accent)] ring-1 ring-[var(--accent)]" : "border-[var(--border-subtle)]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">{plan.name}</h3>
                  {plan.popular && (
                    <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-[10px] font-medium text-white">
                      Most Popular
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">{plan.desc}</p>
                <div className="mt-4 text-3xl font-semibold">
                  {plan.usd === -1 ? "Custom" : price(plan.usd)}
                  {plan.usd >= 0 && <span className="text-xs font-normal text-[var(--text-muted)]"> /mo</span>}
                </div>
                <ul className="mt-5 space-y-2 text-xs text-[var(--text-muted)]">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-[var(--accent)] shrink-0" /> {f}
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href="/desk"
                className={`mt-6 block text-center rounded-full py-2 text-xs font-medium transition ${
                  plan.popular
                    ? "bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]"
                    : "border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]"
                }`}
              >
                {plan.usd === -1 ? "Contact sales" : "Get started"}
              </Link>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-[var(--border-subtle)] py-10 text-center text-xs text-[var(--text-muted)]">
        <div className="mx-auto max-w-6xl px-6 flex flex-wrap items-center justify-between gap-4">
          <span>Pulse Desk · Approval-first AI Social OS + Caplocal Media Engine</span>
          <div className="flex items-center gap-5">
            <Link href="/desk" className="hover:text-[var(--text-primary)]">Approval Desk</Link>
            <Link href="/desk/create" className="hover:text-[var(--text-primary)]">AI Studio</Link>
            <Link href="/desk/media" className="hover:text-[var(--text-primary)]">Caplocal Media</Link>
            <Link href="/desk/settings" className="hover:text-[var(--text-primary)]">MCP Settings</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

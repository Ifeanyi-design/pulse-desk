"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, CheckCircle2, Clock, Copy, ExternalLink, Sparkles, X } from "lucide-react";
import { SocialBadge, SocialIcon } from "@/components/icons/SocialBrandIcons";

interface QueueItem {
  id: string;
  title: string;
  platform: string;
  slot: string;
  score: number;
  source: string;
  caption: string;
  nativeSummary: string;
  approved: boolean;
}

const INITIAL_QUEUE: QueueItem[] = [
  {
    id: "post_1",
    title: "Why browser-side video processing beats server queues",
    platform: "LINKEDIN",
    slot: "Thu 24 Dec, 09:00 Africa/Lagos",
    score: 94,
    source: "AI Writer · Your Claude Key",
    caption:
      "Most social tools still choke on 4 MB video uploads. Moving compression, 9:16 resizing, and Whisper captioning into the browser with Caplocal cut our publishing prep time by 70%.",
    nativeSummary: "Visibility: Public · 1st Comment scheduled (+2 min) · PDF Carousel",
    approved: false,
  },
  {
    id: "post_2",
    title: "Launch thread: Pair Claude or ChatGPT with your social desk",
    platform: "X",
    slot: "Thu 24 Dec, 14:30 Africa/Lagos",
    score: 91,
    source: "Connected AI App · Claude Desktop",
    caption:
      "Generate a one-time pairing code, hand it to Claude or ChatGPT, choose Never Expire or a date, and let your assistant push videos + full native social settings straight to your Review Queue.",
    nativeSummary: "4-part Thread · Reply: Everyone · Auto-plug (+30 min)",
    approved: false,
  },
];

export default function TodayDeskPage() {
  const [queue, setQueue] = useState<QueueItem[]>(INITIAL_QUEUE);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showQuickStart, setShowQuickStart] = useState(true);

  const toggleApprove = (id: string) => {
    setQueue((prev) => prev.map((item) => (item.id === id ? { ...item, approved: !item.approved } : item)));
  };

  const approveAll = () => {
    setQueue((prev) => prev.map((item) => ({ ...item, approved: true })));
  };

  const pendingCount = queue.filter((q) => !q.approved).length;
  const approvedCount = queue.filter((q) => q.approved).length;

  return (
    <div className="space-y-6">
      {/* Quick Start Guide */}
      {showQuickStart && (
        <div className="rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-4 sm:p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                Quick Start Guide
              </span>
              <h2 className="font-semibold text-sm sm:text-base mt-0.5">
                How Pulse Desk works in 3 easy steps
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowQuickStart(false)}
              className="rounded-full p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              aria-label="Hide quick start guide"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3 text-xs">
            <Link
              href="/desk/settings?tab=connections"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 text-left hover:border-[var(--accent)] transition"
            >
              <div className="font-semibold text-[var(--accent)]">1. Connect Social Accounts</div>
              <p className="mt-1 text-[var(--text-muted)]">
                Link LinkedIn, X, Instagram, TikTok, or YouTube in one click.
              </p>
            </Link>
            <Link
              href="/desk/create"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 text-left hover:border-[var(--accent)] transition"
            >
              <div className="font-semibold text-[var(--accent)]">2. Write or Generate a Post</div>
              <p className="mt-1 text-[var(--text-muted)]">
                Type an idea, upload a video, or let AI draft in your voice.
              </p>
            </Link>
            <button
              type="button"
              onClick={approveAll}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 text-left hover:border-[var(--accent)] transition"
            >
              <div className="font-semibold text-[var(--accent)]">3. Tap Approve to Schedule</div>
              <p className="mt-1 text-[var(--text-muted)]">
                Nothing publishes without your okay—approve here or via WhatsApp.
              </p>
            </button>
          </div>
        </div>
      )}

      {/* Header Banner */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-2xl sm:text-3xl">Review Queue</h1>
          <p className="mt-1 text-xs sm:text-sm text-[var(--text-muted)]">
            Nothing goes live without your tap. {pendingCount} drafts need review · {approvedCount} scheduled (Africa/Lagos)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/desk/settings?tab=mcp"
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300"
          >
            <SocialIcon platform="WHATSAPP" size="sm" />
            <span>WhatsApp Approvals</span>
          </Link>
          <Link
            href="/desk/create"
            className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium hover:bg-[var(--bg-subtle)] transition"
          >
            Write New Post
          </Link>
          <button
            type="button"
            onClick={approveAll}
            disabled={pendingCount === 0}
            className="rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-50 transition"
          >
            Approve All ({pendingCount})
          </button>
        </div>
      </div>

      {/* Plain-English KPI Row */}
      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Needs Your Approval", value: String(pendingCount), sub: "Safe mode: waits for you" },
          { label: "Scheduled to Post", value: String(approvedCount), sub: "Timezone: Africa/Lagos" },
          { label: "Avg Quality Score", value: "92.5 / 100", sub: "Minimum target: 85" },
          { label: "Connected AI Apps", value: "1 Active", sub: "Claude Desktop ready" },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
            <p className="text-xs text-[var(--text-muted)]">{kpi.label}</p>
            <p className="mt-1 text-2xl font-semibold">{kpi.value}</p>
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Approval Queue */}
      <div className="space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Posts Waiting for You</h2>
        {queue.map((item) => (
          <div key={item.id} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <SocialBadge platform={item.platform} />
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <Sparkles className="h-3 w-3" /> Quality {item.score}/100
                </span>
                <span className="text-xs text-[var(--text-muted)] flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> {item.slot}
                </span>
              </div>
              <span className="text-xs text-[var(--text-muted)]">{item.source}</span>
            </div>

            <h3 className="font-semibold text-base">{item.title}</h3>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">{item.caption}</p>
            <p className="text-xs text-[var(--accent)] font-medium">{item.nativeSummary}</p>

            <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(`${window.location.origin}/review/${item.id}`);
                    setCopiedId(item.id);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3 py-1.5 text-xs hover:bg-[var(--bg-subtle)]"
                >
                  {copiedId === item.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedId === item.id ? "Link copied" : "Share review link"}
                </button>
                <Link
                  href={`/review/${item.id}`}
                  className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  Preview <ExternalLink className="h-3 w-3" />
                </Link>
              </div>

              <button
                type="button"
                onClick={() => toggleApprove(item.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition inline-flex items-center gap-1.5 ${
                  item.approved
                    ? "border border-emerald-600 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10"
                    : "bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]"
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {item.approved ? "Approved & Scheduled (Undo)" : "Approve & Schedule"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

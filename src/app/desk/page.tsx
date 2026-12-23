"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, Copy, ExternalLink, Sparkles, Check } from "lucide-react";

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
    platform: "LinkedIn",
    slot: "Thu 24 Dec, 09:00 Africa/Lagos",
    score: 94,
    source: "AI Studio · BYOK Claude",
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
    source: "External MCP · Claude Desktop",
    caption:
      "Generate a one-time Pair Key, hand it to Claude or ChatGPT, choose Never Expire or a date, and let your agent push videos + full native social settings straight to your Approval Desk.",
    nativeSummary: "4-part Thread · Reply: Everyone · Auto-plug (+30 min)",
    approved: false,
  },
];

export default function TodayDeskPage() {
  const [queue, setQueue] = useState<QueueItem[]>(INITIAL_QUEUE);
  const [copiedId, setCopiedId] = useState<string | null>(null);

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
      {/* Header Banner */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-3xl">Today&apos;s Approval Desk</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {pendingCount} waiting for sign-off · {approvedCount} approved & queued in UTC (Africa/Lagos)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/desk/create"
            className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium hover:bg-[var(--bg-subtle)] transition"
          >
            Create with AI
          </Link>
          <button
            onClick={approveAll}
            disabled={pendingCount === 0}
            className="rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-50 transition"
          >
            Approve all ready ({pendingCount})
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Waiting approval", value: String(pendingCount), sub: "Approval-first guard active" },
          { label: "Approved & queued", value: String(approvedCount), sub: "UTC + Africa/Lagos DST-safe" },
          { label: "Avg AI Quality Score", value: "92.5 / 100", sub: "Threshold: 85 / 100" },
          { label: "Paired MCP Agents", value: "1 Active", sub: "Claude Desktop (Never expires)" },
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
        <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">Approval Queue</h2>
        {queue.map((item) => (
          <div key={item.id} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-semibold">
                  {item.platform}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <Sparkles className="h-3 w-3" /> {item.score}/100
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
                  onClick={() => {
                    navigator.clipboard?.writeText(`${window.location.origin}/review/${item.id}`);
                    setCopiedId(item.id);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3 py-1.5 text-xs hover:bg-[var(--bg-subtle)]"
                >
                  {copiedId === item.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedId === item.id ? "Client link copied" : "Copy client magic link"}
                </button>
                <Link
                  href={`/review/${item.id}`}
                  className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  Preview <ExternalLink className="h-3 w-3" />
                </Link>
              </div>

              <button
                onClick={() => toggleApprove(item.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition inline-flex items-center gap-1.5 ${
                  item.approved
                    ? "border border-emerald-600 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10"
                    : "bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]"
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {item.approved ? "Approved & Queued (Undo)" : "Approve & schedule"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

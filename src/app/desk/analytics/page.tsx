import React from "react";
import { TrendingUp, Sparkles } from "lucide-react";

export default function AnalyticsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif-display text-3xl">Closed-Loop Social Analytics</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Live platform performance metrics automatically feed top-performing hooks back into your Brand Memory.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Impressions (30d)", value: "148.2K", delta: "+34%" },
          { label: "Avg Engagement Rate", value: "6.4%", delta: "+1.8%" },
          { label: "Saves & Shares", value: "3,412", delta: "+41%" },
          { label: "Link Clicks (1st Comments)", value: "2,190", delta: "+27%" },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
            <p className="text-xs text-[var(--text-muted)]">{kpi.label}</p>
            <p className="mt-1 text-2xl font-semibold">{kpi.value}</p>
            <p className="mt-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <TrendingUp className="h-3 w-3" /> {kpi.delta} vs prior 30d
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-4">
        <h2 className="font-semibold text-base flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--accent)]" /> Winning Hooks Fed Back into Brand Memory
        </h2>
        <div className="space-y-2.5 text-sm">
          {[
            { platform: "LinkedIn · PDF Carousel", er: "8.9% ER", hook: "Why we moved 100% of our video transcoding into the browser..." },
            { platform: "Instagram · Trial Reel", er: "7.4% ER", hook: "Stop letting TikTok UI buttons cover your captions (Safe-Zone guide)..." },
            { platform: "X · 5-Part Thread", er: "5.2% ER", hook: "We replaced 4 SaaS tools with one MCP server connected to Claude..." },
          ].map((w, i) => (
            <div key={i} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-semibold text-[var(--accent)]">{w.platform}</span>
                <p className="text-sm mt-0.5">{w.hook}</p>
              </div>
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {w.er}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

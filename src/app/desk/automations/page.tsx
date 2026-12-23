"use client";

import React, { useState } from "react";
import { Zap, Plus } from "lucide-react";

const INITIAL_AUTOMATIONS = [
  { id: "auto_1", name: "GitHub Release -> LinkedIn + X Launch Thread", trigger: "GitHub Webhook", approval: "WhatsApp + Desk", active: true },
  { id: "auto_2", name: "Daily Hacker News AI Trend Digest", trigger: "Cron · Mon–Fri 08:00", approval: "Approval Queue (Score >= 85)", active: true },
  { id: "auto_3", name: "Blog RSS -> 4:5 Carousel + Threads Summary", trigger: "RSS Feed", approval: "Telegram", active: false },
];

export default function AutomationsPage() {
  const [items, setItems] = useState(INITIAL_AUTOMATIONS);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-3xl">Automations & Event Pipelines</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Trigger AI drafting from cron schedules, GitHub releases, RSS feeds, or webhooks—routed to your Approval Desk, WhatsApp, or Telegram.
          </p>
        </div>
        <button className="rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white inline-flex items-center gap-1.5">
          <Plus className="h-3.5 w-3.5" /> New automation
        </button>
      </div>

      <div className="grid gap-4">
        {items.map((a) => (
          <div key={a.id} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Zap className="h-5 w-5 text-[var(--accent)] mt-0.5" />
              <div>
                <h3 className="font-semibold text-sm">{a.name}</h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Trigger: {a.trigger} · Approval: {a.approval}
                </p>
              </div>
            </div>
            <button
              onClick={() => setItems((prev) => prev.map((x) => (x.id === a.id ? { ...x, active: !x.active } : x)))}
              className={`rounded-full px-3.5 py-1 text-xs font-medium ${
                a.active ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : "bg-[var(--bg-subtle)] text-[var(--text-muted)]"
              }`}
            >
              {a.active ? "Active" : "Paused"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

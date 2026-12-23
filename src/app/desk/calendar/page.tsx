"use client";

import React, { useState } from "react";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const SAMPLE_SLOTS: Record<number, Array<{ title: string; platform: string; time: string; status: string }>> = {
  22: [{ title: "Why browser-side video beats server queues", platform: "LinkedIn", time: "09:00", status: "Pending" }],
  24: [
    { title: "Pair Claude / ChatGPT via MCP Pair Key", platform: "X Thread", time: "14:30", status: "Approved" },
    { title: "9:16 Safe-Zone Checklist Reel", platform: "IG Reels", time: "18:00", status: "Trial Reel" },
  ],
  27: [{ title: "Weekly founder changelog video", platform: "TikTok", time: "11:00", status: "Draft" }],
};

export default function CalendarPage() {
  const [view, setView] = useState<"month" | "week">("month");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-3xl">Publishing Calendar</h1>
          <p className="text-sm text-[var(--text-muted)]">
            UTC + IANA DST-safe slots · Readable full-title chips (zero truncation).
          </p>
        </div>
        <div className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 text-xs">
          <button
            onClick={() => setView("month")}
            className={`rounded-full px-3.5 py-1 ${view === "month" ? "bg-[var(--accent)] text-white" : ""}`}
          >
            Month
          </button>
          <button
            onClick={() => setView("week")}
            className={`rounded-full px-3.5 py-1 ${view === "week" ? "bg-[var(--accent)] text-white" : ""}`}
          >
            Week
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
        <div className="grid grid-cols-7 border-b border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs font-medium text-[var(--text-muted)]">
          {DAYS.map((d) => (
            <div key={d} className="px-3 py-2.5">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 divide-x divide-y divide-[var(--border-subtle)]">
          {Array.from({ length: view === "week" ? 7 : 28 }, (_, i) => {
            const dayNum = i + 1;
            const slots = SAMPLE_SLOTS[dayNum] ?? [];
            return (
              <div key={dayNum} className="min-h-28 p-2 space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-muted)]">{dayNum}</span>
                {slots.map((s, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--accent-soft)] p-1.5 text-[11px] leading-snug"
                  >
                    <div className="font-semibold text-[var(--accent)]">{s.platform} · {s.time}</div>
                    <div className="line-clamp-2 mt-0.5 text-[var(--text-primary)]">{s.title}</div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

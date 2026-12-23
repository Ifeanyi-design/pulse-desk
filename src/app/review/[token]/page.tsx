"use client";

import React, { useState } from "react";
import { CheckCircle2, MessageSquare, ShieldCheck } from "lucide-react";

export default function ClientReviewPortalPage({ params }: { params: Promise<{ token: string }> }) {
  const [decision, setDecision] = useState<"pending" | "approved" | "revision">("pending");
  const [comment, setComment] = useState("");

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)] py-12 px-6">
      <div className="mx-auto max-w-2xl rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 space-y-6 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
            <ShieldCheck className="h-4 w-4" /> Pulse Desk · No-Login Client Approval Portal
          </span>
          <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-1 text-xs text-[var(--text-muted)]">
            Magic Link Active
          </span>
        </div>

        <div>
          <h1 className="font-serif-display text-3xl">Review & Approve Scheduled Post</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            LinkedIn + X · Scheduled for Thu 24 Dec, 09:00 Africa/Lagos
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-5 text-sm leading-relaxed">
          Most social tools still choke on 4 MB video uploads. Moving compression, 9:16 resizing, and Whisper captioning into the browser with Caplocal cut our publishing prep time by 70%.
        </div>

        <div className="space-y-2">
          <label className="text-xs font-medium text-[var(--text-muted)] flex items-center gap-1.5">
            <MessageSquare className="h-3.5 w-3.5" /> Optional inline feedback for the team
          </label>
          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Looks great—or suggest an edit..."
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3 text-sm"
          />
        </div>

        {decision === "pending" ? (
          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              onClick={() => setDecision("revision")}
              className="rounded-full border border-[var(--border-subtle)] px-5 py-2 text-xs font-medium hover:bg-[var(--bg-subtle)]"
            >
              Request edits
            </button>
            <button
              onClick={() => setDecision("approved")}
              className="rounded-full bg-[var(--accent)] px-5 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] inline-flex items-center gap-1.5"
            >
              <CheckCircle2 className="h-4 w-4" /> Approve & Queue Post
            </button>
          </div>
        ) : (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-4 text-sm text-emerald-700 dark:text-emerald-300 font-medium">
            {decision === "approved"
              ? "Approved! This post is now queued for single-delivery publishing."
              : "Revision request sent back to the Pulse Desk team."}
          </div>
        )}
      </div>
    </div>
  );
}

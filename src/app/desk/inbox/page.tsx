"use client";

import React, { useState } from "react";
import { Inbox, Sparkles, Send } from "lucide-react";

const SAMPLE_INBOX = [
  {
    id: "inb_1",
    platform: "LinkedIn",
    author: "Tunde A.",
    intent: 92,
    body: "Does Pulse Desk support connecting my own Claude Desktop via MCP without giving it direct publish rights?",
    aiReply: "Yes! You generate a one-time Pair Key, set your expiry (or Never Expire), and lock the token to 'Approval Queue Only' so every draft still waits for your sign-off.",
  },
  {
    id: "inb_2",
    platform: "Instagram",
    author: "@maya.builds",
    intent: 84,
    body: "Wait, the 9:16 caption safe-zone checker runs locally without uploading my raw 2GB clip first?",
    aiReply: "100% locally via our embedded Caplocal engine (WebCodecs). Your clip gets trimmed, resized, and captioned right in your browser before uploading.",
  },
];

export default function InboxPage() {
  const [handled, setHandled] = useState<string[]>([]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif-display text-3xl">Unified Inbox & Lead Radar</h1>
        <p className="text-sm text-[var(--text-muted)]">
          API-synced comments and DMs scored by buyer intent—with Brand Memory AI reply drafts ready in one click.
        </p>
      </div>

      <div className="space-y-4">
        {SAMPLE_INBOX.filter((i) => !handled.includes(i.id)).map((item) => (
          <div key={item.id} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Inbox className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span className="font-semibold">{item.platform}</span>
                <span className="text-[var(--text-muted)]">· {item.author}</span>
              </div>
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-semibold text-amber-700 dark:text-amber-300">
                High-Intent Lead ({item.intent}/100)
              </span>
            </div>
            <p className="text-sm">{item.body}</p>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5 space-y-2">
              <div className="text-xs font-medium text-[var(--accent)] flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" /> Brand-Voice Suggested Reply
              </div>
              <p className="text-xs text-[var(--text-muted)]">{item.aiReply}</p>
              <div className="flex justify-end">
                <button
                  onClick={() => setHandled((prev) => [...prev, item.id])}
                  className="rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-xs font-medium text-white inline-flex items-center gap-1.5"
                >
                  <Send className="h-3 w-3" /> Send Reply
                </button>
              </div>
            </div>
          </div>
        ))}
        {handled.length === SAMPLE_INBOX.length && (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--text-muted)]">
            Every comment and DM in this view has been handled.
          </div>
        )}
      </div>
    </div>
  );
}

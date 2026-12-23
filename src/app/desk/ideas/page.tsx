"use client";

import React, { useState } from "react";
import { Lightbulb, Pin } from "lucide-react";

const TOPICS = ["AI Workflows", "Founder Lessons", "Product Updates", "Video Editing", "MCP & Agents", "Startups", "Design & UX"];

export default function IdeasPage() {
  const [notes, setNotes] = useState([
    { id: "n1", headline: "Compare local WebCodecs vs cloud transcoding", body: "Show real before/after speed using Caplocal inside Pulse Desk.", color: "bg-amber-500/10 border-amber-500/30" },
    { id: "n2", headline: "Claude MCP demo video (45s Reel)", body: "Generate a one-time Pair Key and watch Claude schedule a post with Trial Reels ON.", color: "bg-teal-500/10 border-teal-500/30" },
  ]);
  const [headline, setHeadline] = useState("");
  const [body, setBody] = useState("");

  const addNote = () => {
    if (!headline.trim()) return;
    setNotes((prev) => [{ id: `n_${Date.now()}`, headline, body, color: "bg-indigo-500/10 border-indigo-500/30" }, ...prev]);
    setHeadline("");
    setBody("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif-display text-3xl">Ideas & Live Trends</h1>
        <p className="text-sm text-[var(--text-muted)]">Pin quick sticky notes and turn niche trends into multi-platform drafts.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TOPICS.map((t) => (
          <span key={t} className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1 text-xs">
            {t}
          </span>
        ))}
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3 max-w-2xl">
        <div className="text-xs font-semibold flex items-center gap-1.5 text-[var(--accent)]">
          <Lightbulb className="h-4 w-4" /> Pin a Sticky Idea
        </div>
        <input
          value={headline}
          onChange={(e) => setHeadline(e.target.value)}
          placeholder="Idea headline..."
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm"
        />
        <textarea
          rows={2}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Angle, proof point, or link..."
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm"
        />
        <button onClick={addNote} className="rounded-full bg-[var(--accent)] px-4 py-1.5 text-xs font-medium text-white inline-flex items-center gap-1.5">
          <Pin className="h-3.5 w-3.5" /> Pin sticky note
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {notes.map((n) => (
          <div key={n.id} className={`rounded-2xl border p-4 ${n.color}`}>
            <h3 className="font-semibold text-sm">{n.headline}</h3>
            <p className="mt-1.5 text-xs text-[var(--text-muted)]">{n.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

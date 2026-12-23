import React from "react";
import { CaplocalMediaStudio } from "@/components/desk/CaplocalMediaStudio";

export default function MediaPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif-display text-3xl">Media Library & Caplocal Studio</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Process video & audio locally in your browser via Caplocal (up to 5 GB R2 storage) or browse assets pushed by Claude & ChatGPT over MCP.
        </p>
      </div>
      <CaplocalMediaStudio />
    </div>
  );
}

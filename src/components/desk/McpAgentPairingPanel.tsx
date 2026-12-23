"use client";

import React, { useState } from "react";
import { Check, Copy, KeyRound, ShieldAlert, Trash2, RefreshCw } from "lucide-react";

interface PairedAgent {
  id: string;
  agentName: string;
  vendor: string;
  tokenPrefix: string;
  expiresAt: string;
  approvalPolicy: string;
  scopes: string[];
  lastUsed: string;
}

const INITIAL_AGENTS: PairedAgent[] = [
  {
    id: "tok_1",
    agentName: "Claude Desktop (MacBook)",
    vendor: "claude",
    tokenPrefix: "pdtok_4f8a...",
    expiresAt: "Never expires",
    approvalPolicy: "Approval Queue Only",
    scopes: ["brand:read", "media:upload", "drafts:create", "posts:schedule"],
    lastUsed: "12 mins ago",
  },
];

export function McpAgentPairingPanel() {
  const [label, setLabel] = useState("ChatGPT / Claude External Agent");
  const [expiry, setExpiry] = useState<"7d" | "30d" | "90d" | "never" | "custom">("never");
  const [customDate, setCustomDate] = useState("");
  const [approvalPolicy, setApprovalPolicy] = useState("ALWAYS_APPROVAL_QUEUE");
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [agents, setAgents] = useState<PairedAgent[]>(INITIAL_AGENTS);

  const handleGenerateKey = () => {
    const randomPart = Array.from(crypto.getRandomValues(new Uint8Array(12)))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    setGeneratedKey(`pdpair_${randomPart}`);
    setCopied(false);
  };

  const handleSimulatePair = () => {
    if (!generatedKey) return;
    const expiryLabel =
      expiry === "never"
        ? "Never expires"
        : expiry === "custom" && customDate
          ? `Expires ${customDate}`
          : `Expires in ${expiry}`;

    setAgents((prev) => [
      {
        id: `tok_${Date.now()}`,
        agentName: label,
        vendor: label.toLowerCase().includes("chatgpt") ? "chatgpt" : "claude",
        tokenPrefix: `pdtok_${generatedKey.slice(7, 11)}...`,
        expiresAt: expiryLabel,
        approvalPolicy:
          approvalPolicy === "DIRECT_SCHEDULE" ? "Direct Schedule Allowed" : "Approval Queue Only",
        scopes: ["brand:read", "media:upload", "drafts:create", "posts:schedule"],
        lastUsed: "Just paired",
      },
      ...prev,
    ]);
    setGeneratedKey(null);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-[var(--accent)]" /> Connect External AI Agents (MCP + REST API)
            </h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Generate a <strong>one-time-use Pair Key</strong> to link Claude, ChatGPT, or Cursor. Once paired, choose whether the token expires on a date or <strong>never expires</strong>.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-3 text-sm">
          <label className="space-y-1">
            <span className="text-xs text-[var(--text-muted)]">Agent Name</span>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm"
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs text-[var(--text-muted)]">Post-Pairing Token Expiry</span>
            <select
              value={expiry}
              onChange={(e) => setExpiry(e.target.value as typeof expiry)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm"
            >
              <option value="never">Never expire (until revoked)</option>
              <option value="7d">7 days</option>
              <option value="30d">30 days</option>
              <option value="90d">90 days</option>
              <option value="custom">Custom expiry date</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-xs text-[var(--text-muted)]">Publishing Safety Policy</span>
            <select
              value={approvalPolicy}
              onChange={(e) => setApprovalPolicy(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm"
            >
              <option value="ALWAYS_APPROVAL_QUEUE">Always require human approval</option>
              <option value="AUTO_ABOVE_QUALITY">Follow workspace autonomy slider</option>
              <option value="DIRECT_SCHEDULE">Allow direct scheduling</option>
            </select>
          </label>
        </div>

        {expiry === "custom" && (
          <div className="mt-3 max-w-xs">
            <label className="space-y-1 text-xs text-[var(--text-muted)] block">
              <span>Select exact expiry date</span>
              <input
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </label>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            onClick={handleGenerateKey}
            className="rounded-full bg-[var(--accent)] px-5 py-2 text-sm font-medium text-white hover:bg-[var(--accent-hover)] transition"
          >
            Generate One-Time Pair Key
          </button>
          <span className="text-xs text-[var(--text-muted)]">
            MCP Endpoint: <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5">/api/mcp</code>
          </span>
        </div>

        {generatedKey && (
          <div className="mt-5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4" /> Single-Use Pair Key (burns immediately on first use · expires in 10 min)
              </span>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(generatedKey);
                  setCopied(true);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-card)] px-2.5 py-1 text-xs font-medium border border-[var(--border-subtle)]"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy key"}
              </button>
            </div>
            <code className="block rounded-lg bg-zinc-950 text-emerald-400 px-3 py-2 text-xs font-mono break-all">
              {generatedKey}
            </code>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--text-muted)]">
                External agents exchange this at <code>POST /api/v1/agents/pair</code> to receive their persistent Bearer token.
              </span>
              <button
                onClick={handleSimulatePair}
                className="inline-flex items-center gap-1 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 px-3 py-1 font-medium"
              >
                <RefreshCw className="h-3 w-3" /> Complete Pairing Preview
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Active Paired Agents Table */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
        <h3 className="font-semibold text-base">Paired External Agents ({agents.length})</h3>
        <div className="mt-4 divide-y divide-[var(--border-subtle)]">
          {agents.map((agent) => (
            <div key={agent.id} className="py-3.5 flex flex-wrap items-center justify-between gap-4 text-sm">
              <div>
                <div className="font-medium flex items-center gap-2">
                  {agent.agentName}
                  <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-mono text-[var(--text-muted)]">
                    {agent.tokenPrefix}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                  <span>{agent.expiresAt}</span>
                  <span>·</span>
                  <span>{agent.approvalPolicy}</span>
                  <span>·</span>
                  <span>Last used: {agent.lastUsed}</span>
                </div>
              </div>
              <button
                onClick={() => setAgents((prev) => prev.filter((a) => a.id !== agent.id))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-500/10 transition"
              >
                <Trash2 className="h-3.5 w-3.5" /> Revoke
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  Calendar,
  ChevronDown,
  Film,
  Inbox,
  KeyRound,
  Lightbulb,
  Moon,
  Plus,
  Search,
  Settings,
  Sparkles,
  Sun,
  Zap,
  CheckSquare,
} from "lucide-react";

const WORKSPACES = [
  { id: "ws_1", name: "Ifeanyi's Workspace", tz: "Africa/Lagos", plan: "Pro" },
  { id: "ws_2", name: "Caplocal Studio", tz: "Europe/London", plan: "Business" },
  { id: "ws_3", name: "Client: Acme Labs", tz: "America/New_York", plan: "Agency" },
];

const NAV_GROUPS = [
  {
    label: "Desk",
    items: [{ href: "/desk", label: "Today", icon: CheckSquare, badge: "2" }],
  },
  {
    label: "Content",
    items: [
      { href: "/desk/create", label: "AI Studio", icon: Sparkles },
      { href: "/desk/media", label: "Media & Caplocal", icon: Film },
      { href: "/desk/calendar", label: "Calendar", icon: Calendar },
      { href: "/desk/automations", label: "Automations", icon: Zap },
      { href: "/desk/ideas", label: "Ideas & Trends", icon: Lightbulb },
    ],
  },
  {
    label: "Insights",
    items: [
      { href: "/desk/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/desk/inbox", label: "Unified Inbox", icon: Inbox },
    ],
  },
  {
    label: "Configuration",
    items: [
      { href: "/desk/settings?tab=mcp", label: "MCP & AI Agents", icon: KeyRound },
      { href: "/desk/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function DeskShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [activeWs, setActiveWs] = useState(WORKSPACES[0]);
  const [wsOpen, setWsOpen] = useState(false);
  const [dark, setDark] = useState(false);

  const toggleDark = () => {
    setDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  };

  return (
    <div className="min-h-screen flex bg-[var(--bg-page)] text-[var(--text-primary)]">
      {/* Left Sidebar (Multi-brand switcher, zero label clipping) */}
      <aside className="w-64 shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-card)] hidden md:flex flex-col justify-between p-4">
        <div className="space-y-6">
          {/* Multi-Brand Workspace Switcher */}
          <div className="relative">
            <button
              onClick={() => setWsOpen((o) => !o)}
              className="w-full flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2.5 text-left hover:bg-[var(--bg-subtle)] transition"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{activeWs.name}</p>
                <p className="text-[11px] text-[var(--text-muted)] truncate">{activeWs.tz}</p>
              </div>
              <ChevronDown className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
            </button>
            {wsOpen && (
              <div className="absolute left-0 right-0 mt-1.5 z-30 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1.5 shadow-lg">
                {WORKSPACES.map((ws) => (
                  <button
                    key={ws.id}
                    onClick={() => {
                      setActiveWs(ws);
                      setWsOpen(false);
                    }}
                    className={`w-full text-left rounded-lg px-2.5 py-2 text-xs transition ${
                      ws.id === activeWs.id ? "bg-[var(--accent-soft)] text-[var(--accent)] font-medium" : "hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    <div className="font-medium">{ws.name}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">{ws.tz} · {ws.plan}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <nav className="space-y-5">
            {NAV_GROUPS.map((group) => (
              <div key={group.label}>
                <p className="px-2.5 mb-1.5 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  {group.label}
                </p>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;
                    return (
                      <Link
                        key={item.href + item.label}
                        href={item.href}
                        className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm transition ${
                          isActive
                            ? "bg-[var(--accent-soft)] text-[var(--accent)] font-medium"
                            : "text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0" />
                          <span>{item.label}</span>
                        </span>
                        {item.badge && (
                          <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-[10px] font-semibold text-white">
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5 text-xs">
          <div className="flex items-center justify-between font-medium">
            <span>{activeWs.plan} Plan</span>
            <span className="text-emerald-600 dark:text-emerald-400">BYOK Active</span>
          </div>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">R2 Storage: 1.4 GB / 50 GB</p>
          <Link
            href="/desk/settings?tab=plan"
            className="mt-2.5 block text-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] py-1.5 font-medium hover:bg-[var(--bg-subtle)] transition"
          >
            Manage plan & keys
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-card)]/90 backdrop-blur px-6 py-3">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Quick search posts, ideas, media, or MCP logs..."
              className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-page)] pl-9 pr-4 py-1.5 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleDark}
              aria-label="Toggle dark mode"
              className="rounded-full border border-[var(--border-subtle)] p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              aria-label="Notifications"
              className="rounded-full border border-[var(--border-subtle)] p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <Bell className="h-4 w-4" />
            </button>
            <Link
              href="/desk/create"
              className="rounded-full bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white hover:bg-[var(--accent-hover)] transition flex items-center gap-1.5"
            >
              <Plus className="h-4 w-4" /> New draft
            </Link>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}

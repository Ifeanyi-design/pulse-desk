"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Calendar,
  CheckSquare,
  ChevronDown,
  Film,
  Inbox,
  KeyRound,
  Lightbulb,
  Menu,
  Moon,
  PenSquare,
  Plus,
  Search,
  Settings,
  Sun,
  X,
  Zap,
} from "lucide-react";
import { PwaInstallButton } from "@/components/pwa/PwaInstallButton";

const WORKSPACES = [
  { id: "ws_1", name: "Ifeanyi's Workspace", tz: "Africa/Lagos", plan: "Pro" },
  { id: "ws_2", name: "Caplocal Studio", tz: "Europe/London", plan: "Business" },
  { id: "ws_3", name: "Client: Acme Labs", tz: "America/New_York", plan: "Agency" },
];

const NAV_GROUPS = [
  {
    label: "Daily Workflow",
    items: [
      { href: "/desk", label: "Review Queue", icon: CheckSquare, badge: "2" },
      { href: "/desk/create", label: "Write & Schedule", icon: PenSquare },
      { href: "/desk/calendar", label: "Schedule Calendar", icon: Calendar },
    ],
  },
  {
    label: "Studio & Growth",
    items: [
      { href: "/desk/media", label: "Video & Media", icon: Film },
      { href: "/desk/automations", label: "Auto-Post Rules", icon: Zap },
      { href: "/desk/ideas", label: "Post Ideas", icon: Lightbulb },
      { href: "/desk/analytics", label: "Performance", icon: BarChart3 },
      { href: "/desk/inbox", label: "Messages & Replies", icon: Inbox },
    ],
  },
  {
    label: "Setup & AI",
    items: [
      { href: "/desk/settings?tab=mcp", label: "Connect Claude / ChatGPT", icon: KeyRound },
      { href: "/desk/settings", label: "Settings", icon: Settings },
    ],
  },
];

const MOBILE_BOTTOM_TABS = [
  { href: "/desk", label: "Queue", icon: CheckSquare, badge: "2" },
  { href: "/desk/create", label: "Write", icon: PenSquare },
  { href: "/desk/media", label: "Media", icon: Film },
  { href: "/desk/calendar", label: "Calendar", icon: Calendar },
];

export function DeskShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [activeWs, setActiveWs] = useState(WORKSPACES[0]);
  const [wsOpen, setWsOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [dark, setDark] = useState(false);

  const toggleDark = () => {
    setDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  };

  const allItems = NAV_GROUPS.flatMap((g) => g.items);
  const activeItem = allItems.find((i) => i.href === pathname) || allItems[0];

  const renderSidebarContent = (isMobile: boolean) => (
    <>
      <div className="space-y-5">
        {/* Brand Header */}
        <div className="flex items-center justify-between">
          <Link href="/" onClick={() => setMobileNavOpen(false)} className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent)] text-white font-serif-display text-lg font-bold shadow-xs">
              P
            </span>
            <div>
              <p className="font-semibold text-sm leading-tight">Pulse Desk</p>
              <p className="text-[10px] text-[var(--text-muted)]">Social Media OS</p>
            </div>
          </Link>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="rounded-full p-2 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
              aria-label="Close navigation menu"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Workspace Switcher */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setWsOpen((o) => !o)}
            className="w-full flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-left hover:bg-[var(--bg-subtle)] transition"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">{activeWs.name}</p>
              <p className="text-[10px] text-[var(--text-muted)] truncate">{activeWs.tz}</p>
            </div>
            <ChevronDown className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
          </button>
          {wsOpen && (
            <div className="absolute left-0 right-0 mt-1.5 z-30 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1.5 shadow-lg">
              {WORKSPACES.map((ws) => (
                <button
                  type="button"
                  key={ws.id}
                  onClick={() => {
                    setActiveWs(ws);
                    setWsOpen(false);
                  }}
                  className={`w-full text-left rounded-lg px-2.5 py-2 text-xs transition ${
                    ws.id === activeWs.id
                      ? "bg-[var(--accent-soft)] text-[var(--accent)] font-medium"
                      : "hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <div className="font-medium">{ws.name}</div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {ws.tz} · {ws.plan}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Grouped Plain-English Navigation */}
        <nav className="space-y-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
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
                      onClick={() => setMobileNavOpen(false)}
                      className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                        isActive
                          ? "bg-[var(--accent-soft)] text-[var(--accent)] font-semibold"
                          : "text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </span>
                      {item.badge && (
                        <span className="rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-semibold text-white">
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

      {/* Pinned Footer Actions */}
      <div className="space-y-2.5 pt-4 mt-4 border-t border-[var(--border-subtle)]">
        <PwaInstallButton variant="sidebar" />
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3 text-xs">
          <div className="flex items-center justify-between font-medium">
            <span>{activeWs.plan} Plan</span>
            <span className="text-emerald-600 dark:text-emerald-400">Own AI Key ON</span>
          </div>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">Storage: 1.4 GB / 50 GB</p>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)]">
      {/* FIXED Desktop Sidebar (stays pinned while content scrolls) */}
      <aside className="fixed inset-y-0 left-0 z-30 w-64 border-r border-[var(--border-subtle)] bg-[var(--bg-card)] hidden lg:flex flex-col justify-between p-4 overflow-y-auto">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-[var(--bg-card)] border-r border-[var(--border-subtle)] p-4 flex flex-col justify-between overflow-y-auto shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area (offset by fixed sidebar on desktop) */}
      <div className="lg:pl-64 min-h-screen flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-card)]/95 backdrop-blur px-4 sm:px-6 py-3">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden rounded-xl border border-[var(--border-subtle)] p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] shrink-0"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="lg:hidden min-w-0">
              <p className="font-semibold text-sm truncate">{activeItem.label}</p>
              <p className="text-[10px] text-[var(--text-muted)] truncate">{activeWs.name}</p>
            </div>
            <div className="relative hidden lg:block flex-1 max-w-md">
              <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search posts, videos, or settings..."
                className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-page)] pl-9 pr-4 py-1.5 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleDark}
              aria-label="Switch light or dark mode"
              className="rounded-full border border-[var(--border-subtle)] p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              href="/desk/create"
              className="rounded-full bg-[var(--accent)] px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[var(--accent-hover)] transition flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="h-4 w-4" />
              <span>New Post</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 pb-24 lg:pb-8 max-w-6xl w-full mx-auto min-w-0">
          {children}
        </main>
      </div>

      {/* Fixed Mobile Bottom Navigation Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-30 lg:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-card)]/95 backdrop-blur px-2 pt-1.5 pb-safe">
        <div className="grid grid-cols-5 gap-1">
          {MOBILE_BOTTOM_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`relative flex flex-col items-center justify-center py-1 rounded-xl text-[10px] font-medium ${
                  isActive ? "text-[var(--accent)] font-semibold bg-[var(--accent-soft)]" : "text-[var(--text-muted)]"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="mt-0.5">{tab.label}</span>
                {tab.badge && (
                  <span className="absolute top-0.5 right-3 rounded-full bg-[var(--accent)] px-1 text-[9px] text-white">
                    {tab.badge}
                  </span>
                )}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="flex flex-col items-center justify-center py-1 rounded-xl text-[10px] font-medium text-[var(--text-muted)]"
          >
            <Menu className="h-4 w-4" />
            <span className="mt-0.5">More</span>
          </button>
        </div>
      </nav>
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Download, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface PwaInstallButtonProps {
  variant?: "sidebar" | "pill" | "hero";
  className?: string;
}

export function PwaInstallButton({ variant = "pill", className = "" }: PwaInstallButtonProps) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    if (window.matchMedia("(display-mode: standalone)").matches) {
      setInstalled(true);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
      setModalOpen(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setInstalled(true);
        setModalOpen(false);
      }
      setDeferredPrompt(null);
      return;
    }
    setModalOpen(true);
  };

  if (installed) return null;

  const btnCls =
    variant === "sidebar"
      ? "w-full flex items-center justify-center gap-2 rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] text-[var(--accent)] py-2 text-xs font-semibold hover:opacity-90 transition"
      : variant === "hero"
        ? "rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-5 py-3 sm:py-2.5 text-sm font-medium hover:bg-[var(--bg-subtle)] inline-flex items-center justify-center gap-1.5 transition"
        : "inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition";

  return (
    <>
      <button type="button" onClick={handleInstallClick} className={`${btnCls} ${className}`}>
        {variant === "hero" ? (
          <Smartphone className="h-4 w-4 text-[var(--accent)]" />
        ) : (
          <Download className="h-3.5 w-3.5" />
        )}
        <span>{variant === "hero" ? "Install as App (PWA)" : "Install App"}</span>
      </button>

      {modalOpen && (
        <div className="fixed inset-0 z-[70] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-4 shadow-2xl text-left">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent)] text-white font-serif-display text-2xl font-bold shadow-sm">
                  P
                </span>
                <div>
                  <h3 className="font-semibold text-base">Install Pulse Desk App</h3>
                  <p className="text-xs text-[var(--text-muted)]">Progressive Web App (PWA) · Mobile &amp; Desktop</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                aria-label="Close install dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              Install Pulse Desk onto your phone home screen or desktop dock for full-screen speed, offline-ready drafts, and instant one-tap approvals.
            </p>

            <div className="space-y-2.5 text-xs">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3">
                <div className="font-semibold">iPhone / iPad (Safari)</div>
                <p className="text-[var(--text-muted)] mt-0.5">
                  Tap the <strong>Share</strong> icon at the bottom of Safari, then choose <strong>Add to Home Screen</strong>.
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3">
                <div className="font-semibold">Android (Chrome)</div>
                <p className="text-[var(--text-muted)] mt-0.5">
                  Tap the <strong>⋮ Menu</strong> in the top-right corner, then tap <strong>Install App</strong> or <strong>Add to Home screen</strong>.
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3">
                <div className="font-semibold">Desktop (Chrome / Edge)</div>
                <p className="text-[var(--text-muted)] mt-0.5">
                  Click the <strong>Install icon</strong> on the right side of the browser address bar.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                <CheckCircle2 className="h-3.5 w-3.5" /> Manifest &amp; Service Worker Active
              </span>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full border border-[var(--border-subtle)] px-3.5 py-1 text-[var(--text-primary)] font-medium hover:bg-[var(--bg-subtle)]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

"use client";

import React from "react";

export type SocialPlatformKey =
  | "LINKEDIN"
  | "X"
  | "INSTAGRAM"
  | "TIKTOK"
  | "FACEBOOK"
  | "THREADS"
  | "YOUTUBE_SHORTS"
  | "BLUESKY"
  | "WHATSAPP";

const PLATFORM_META: Record<SocialPlatformKey, { label: string; bg: string }> = {
  LINKEDIN: { label: "LinkedIn", bg: "#0A66C2" },
  X: { label: "X (Twitter)", bg: "#111111" },
  INSTAGRAM: {
    label: "Instagram",
    bg: "linear-gradient(45deg,#f09433 0%,#e6683c 25%,#dc2743 50%,#cc2366 75%,#bc1888 100%)",
  },
  TIKTOK: { label: "TikTok", bg: "#09090b" },
  FACEBOOK: { label: "Facebook", bg: "#1877F2" },
  THREADS: { label: "Threads", bg: "#18181b" },
  YOUTUBE_SHORTS: { label: "YouTube Shorts", bg: "#FF0000" },
  BLUESKY: { label: "Bluesky", bg: "#0085FF" },
  WHATSAPP: { label: "WhatsApp", bg: "#25D366" },
};

export function normalizePlatformKey(input: string): SocialPlatformKey {
  const up = input.toUpperCase().replace(/[^A-Z]/g, "");
  if (up.includes("LINKEDIN")) return "LINKEDIN";
  if (up === "X" || up.includes("TWITTER")) return "X";
  if (up.includes("INSTA")) return "INSTAGRAM";
  if (up.includes("TIKTOK")) return "TIKTOK";
  if (up.includes("FACE")) return "FACEBOOK";
  if (up.includes("THREAD")) return "THREADS";
  if (up.includes("YOUTUBE") || up.includes("SHORTS")) return "YOUTUBE_SHORTS";
  if (up.includes("BLUE")) return "BLUESKY";
  if (up.includes("WHATSAPP")) return "WHATSAPP";
  return "LINKEDIN";
}

function BrandGlyph({ platform }: { platform: SocialPlatformKey }) {
  switch (platform) {
    case "LINKEDIN":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
        </svg>
      );
    case "X":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case "INSTAGRAM":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
          <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z" />
        </svg>
      );
    case "TIKTOK":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
        </svg>
      );
    case "FACEBOOK":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
          <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z" />
        </svg>
      );
    case "THREADS":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5">
          <path d="M19 12a7 7 0 1 0-2.6 5.45" />
          <path d="M15.5 11.5a3.5 3.5 0 1 0-1 2.47V12a2.5 2.5 0 0 0 5 0v-.5" />
        </svg>
      );
    case "YOUTUBE_SHORTS":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
    case "BLUESKY":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
          <path d="M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8Z" />
        </svg>
      );
    case "WHATSAPP":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
          <path d="M12.031 2c-5.518 0-9.998 4.48-9.998 9.998 0 1.763.46 3.485 1.334 5.002L2 22l5.133-1.347a9.95 9.95 0 0 0 4.898 1.281h.004c5.517 0 9.997-4.48 9.997-9.998A9.93 9.93 0 0 0 19.1 4.93 9.93 9.93 0 0 0 12.031 2zm5.826 14.136c-.246.693-1.44 1.324-1.995 1.404-.51.074-1.158.105-1.868-.121-.431-.138-.984-.322-1.693-.63-2.978-1.288-4.922-4.294-5.07-4.492-.148-.198-1.21-1.61-1.21-3.07 0-1.46.765-2.178 1.036-2.475.272-.297.593-.371.79-.371.198 0 .396.002.569.01.183.009.428-.07.67.512.247.594.84 2.054.914 2.202.074.148.124.321.025.519-.099.198-.148.321-.297.495-.148.173-.312.387-.445.52-.148.148-.303.31-.13.607.173.297.77 1.27 1.653 2.057 1.137 1.013 2.096 1.328 2.393 1.476.297.149.47.124.643-.074.173-.198.742-.866.94-1.163.198-.297.396-.247.668-.148.272.099 1.73.816 2.027.965.297.148.495.222.569.346.074.124.074.718-.172 1.411z" />
        </svg>
      );
  }
}

export function SocialIcon({
  platform,
  size = "md",
}: {
  platform: string;
  size?: "sm" | "md" | "lg";
}) {
  const key = normalizePlatformKey(platform);
  const meta = PLATFORM_META[key];
  const box =
    size === "sm"
      ? "h-5 w-5 rounded-md"
      : size === "lg"
        ? "h-8 w-8 rounded-xl"
        : "h-6 w-6 rounded-lg";
  return (
    <span
      className={`${box} text-white inline-flex items-center justify-center shrink-0 shadow-xs`}
      style={{ background: meta.bg }}
      aria-hidden="true"
    >
      <BrandGlyph platform={key} />
    </span>
  );
}

export function SocialBadge({ platform, label }: { platform: string; label?: string }) {
  const key = normalizePlatformKey(platform);
  const text = label || PLATFORM_META[key].label;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] pl-1 pr-2.5 py-0.5 text-xs font-semibold">
      <SocialIcon platform={key} size="sm" />
      <span>{text}</span>
    </span>
  );
}

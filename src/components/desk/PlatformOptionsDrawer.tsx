"use client";

import React from "react";
import { Sliders } from "lucide-react";
import type { SocialPlatformType } from "@/lib/platforms/schemas";

interface Props {
  platform: SocialPlatformType;
  value: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
}

/**
 * Dynamic Native Platform Settings Drawer.
 * Exposes EVERY native posting option available in each platform's real app & official API.
 */
export function PlatformOptionsDrawer({ platform, value, onChange }: Props) {
  const setField = (key: string, val: unknown) => onChange({ ...value, [key]: val });

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4 space-y-4">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
          <Sliders className="h-3.5 w-3.5" /> Native {platform.replace("_", " ")} Settings
        </span>
        <span className="text-[11px] text-[var(--text-muted)]">Synced with API & MCP schema</span>
      </div>

      {platform === "LINKEDIN" && (
        <div className="grid gap-3 sm:grid-cols-2 text-xs">
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">Post Format</span>
            <select
              value={String(value.postType ?? "TEXT")}
              onChange={(e) => setField("postType", e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
            >
              <option value="TEXT">Text Post</option>
              <option value="IMAGE">Single Image</option>
              <option value="MULTI_IMAGE">Multi-Image (up to 9)</option>
              <option value="DOCUMENT_CAROUSEL">Document PDF Carousel</option>
              <option value="VIDEO">Native Video</option>
              <option value="POLL">LinkedIn Poll</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">Visibility</span>
            <select
              value={String(value.visibility ?? "PUBLIC")}
              onChange={(e) => setField("visibility", e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
            >
              <option value="PUBLIC">Anyone (Public)</option>
              <option value="CONNECTIONS">Connections only</option>
            </select>
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="text-[var(--text-muted)]">Scheduled First Comment (keep links out of main body)</span>
            <input
              type="text"
              value={String(value.firstComment ?? "")}
              onChange={(e) => setField("firstComment", e.target.value)}
              placeholder="Drop your link or CTA here..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
            />
          </label>
          <label className="flex items-center gap-2 sm:col-span-2">
            <input
              type="checkbox"
              checked={Boolean(value.disableLinkPreview)}
              onChange={(e) => setField("disableLinkPreview", e.target.checked)}
            />
            <span>Disable automatic link preview card</span>
          </label>
        </div>
      )}

      {platform === "X" && (
        <div className="grid gap-3 sm:grid-cols-2 text-xs">
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">Post Type</span>
            <select
              value={String(value.postType ?? "SINGLE")}
              onChange={(e) => setField("postType", e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
            >
              <option value="SINGLE">Single Post</option>
              <option value="THREAD">Multi-Post Thread</option>
              <option value="POLL">Poll (2–4 options)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">Who Can Reply</span>
            <select
              value={String(value.replySettings ?? "everyone")}
              onChange={(e) => setField("replySettings", e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
            >
              <option value="everyone">Everyone</option>
              <option value="following">Accounts you follow</option>
              <option value="verified">Verified accounts</option>
              <option value="mentionedUsers">Only people you mention</option>
            </select>
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="text-[var(--text-muted)]">Delayed Auto-Plug Reply</span>
            <input
              type="text"
              value={String(value.autoPlugText ?? "")}
              onChange={(e) => setField("autoPlugText", e.target.value)}
              placeholder="e.g. Try Pulse Desk free -> https://..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
            />
          </label>
        </div>
      )}

      {platform === "INSTAGRAM" && (
        <div className="grid gap-3 sm:grid-cols-2 text-xs">
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">Media Type</span>
            <select
              value={String(value.mediaType ?? "REELS")}
              onChange={(e) => setField("mediaType", e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
            >
              <option value="FEED">Feed Post</option>
              <option value="CAROUSEL">Carousel (up to 20 items)</option>
              <option value="REELS">Reel (9:16)</option>
              <option value="STORIES">Story</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">Collaborators (comma-separated)</span>
            <input
              type="text"
              value={Array.isArray(value.collaborators) ? value.collaborators.join(", ") : ""}
              onChange={(e) =>
                setField(
                  "collaborators",
                  e.target.value.split(",").map((s) => s.trim()).filter(Boolean)
                )
              }
              placeholder="@partner1, @partner2"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
            />
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={value.shareToFeed !== false}
              onChange={(e) => setField("shareToFeed", e.target.checked)}
            />
            <span>Also share Reel to main profile grid</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={Boolean((value.trialReel as { enabled?: boolean } | undefined)?.enabled)}
              onChange={(e) => setField("trialReel", { enabled: e.target.checked, graduationStrategy: "MANUAL" })}
            />
            <span>Publish as Trial Reel (test on non-followers first)</span>
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="text-[var(--text-muted)]">Alt Text (Accessibility & SEO)</span>
            <input
              type="text"
              value={String(value.altText ?? "")}
              onChange={(e) => setField("altText", e.target.value)}
              placeholder="Describe the visual clearly..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
            />
          </label>
        </div>
      )}

      {platform === "TIKTOK" && (
        <div className="grid gap-3 sm:grid-cols-2 text-xs">
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">Delivery Mode</span>
            <select
              value={String(value.deliveryMode ?? "DIRECT_POST")}
              onChange={(e) => setField("deliveryMode", e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
            >
              <option value="DIRECT_POST">Direct Post</option>
              <option value="INBOX_DRAFT">Send to TikTok Inbox Drafts</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[var(--text-muted)]">Privacy Level</span>
            <select
              value={String(value.privacyLevel ?? "PUBLIC_TO_EVERYONE")}
              onChange={(e) => setField("privacyLevel", e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
            >
              <option value="PUBLIC_TO_EVERYONE">Everyone (Public)</option>
              <option value="MUTUAL_FOLLOW_FRIENDS">Friends (Mutual followers)</option>
              <option value="SELF_ONLY">Only Me (Private)</option>
            </select>
          </label>
          <div className="sm:col-span-2 flex flex-wrap gap-4 pt-1">
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={!value.disableComment} onChange={(e) => setField("disableComment", !e.target.checked)} />
              Allow Comments
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={!value.disableDuet} onChange={(e) => setField("disableDuet", !e.target.checked)} />
              Allow Duet
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={!value.disableStitch} onChange={(e) => setField("disableStitch", !e.target.checked)} />
              Allow Stitch
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={Boolean(value.brandOrganicToggle)} onChange={(e) => setField("brandOrganicToggle", e.target.checked)} />
              Your Brand Disclosure
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={Boolean(value.brandContentToggle)} onChange={(e) => setField("brandContentToggle", e.target.checked)} />
              Paid Branded Content
            </label>
          </div>
        </div>
      )}

      {(platform === "FACEBOOK" || platform === "THREADS" || platform === "YOUTUBE_SHORTS" || platform === "BLUESKY") && (
        <div className="grid gap-3 sm:grid-cols-2 text-xs">
          {platform === "YOUTUBE_SHORTS" && (
            <>
              <label className="space-y-1 sm:col-span-2">
                <span className="text-[var(--text-muted)]">Shorts Title (max 100 chars)</span>
                <input
                  type="text"
                  value={String(value.title ?? "")}
                  onChange={(e) => setField("title", e.target.value)}
                  placeholder="Curiosity-driven Shorts title..."
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[var(--text-muted)]">Visibility</span>
                <select
                  value={String(value.visibility ?? "public")}
                  onChange={(e) => setField("visibility", e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
                >
                  <option value="public">Public</option>
                  <option value="unlisted">Unlisted</option>
                  <option value="private">Private</option>
                </select>
              </label>
              <label className="flex items-center gap-2 self-end pb-1.5">
                <input type="checkbox" checked={Boolean(value.madeForKids)} onChange={(e) => setField("madeForKids", e.target.checked)} />
                Made for Kids
              </label>
            </>
          )}
          {platform === "THREADS" && (
            <>
              <label className="space-y-1">
                <span className="text-[var(--text-muted)]">Topic Tag</span>
                <input
                  type="text"
                  value={String(value.topicTag ?? "")}
                  onChange={(e) => setField("topicTag", e.target.value)}
                  placeholder="e.g. BuildInPublic"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[var(--text-muted)]">Reply Control</span>
                <select
                  value={String(value.replyControl ?? "everyone")}
                  onChange={(e) => setField("replyControl", e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
                >
                  <option value="everyone">Everyone</option>
                  <option value="accounts_you_follow">Profiles you follow</option>
                  <option value="mentioned_only">Mentioned only</option>
                </select>
              </label>
            </>
          )}
          {platform === "BLUESKY" && (
            <>
              <label className="space-y-1">
                <span className="text-[var(--text-muted)]">Threadgate (Who can reply)</span>
                <select
                  value={String(value.threadgate ?? "everyone")}
                  onChange={(e) => setField("threadgate", e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
                >
                  <option value="everyone">Everyone</option>
                  <option value="following">Following</option>
                  <option value="mentioned">Mentioned</option>
                  <option value="nobody">Nobody</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[var(--text-muted)]">Language</span>
                <input
                  type="text"
                  value={Array.isArray(value.languages) ? value.languages.join(", ") : "en"}
                  onChange={(e) => setField("languages", e.target.value.split(",").map((s) => s.trim()))}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
                />
              </label>
            </>
          )}
          {platform === "FACEBOOK" && (
            <>
              <label className="space-y-1">
                <span className="text-[var(--text-muted)]">Format</span>
                <select
                  value={String(value.postType ?? "FEED")}
                  onChange={(e) => setField("postType", e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
                >
                  <option value="FEED">Feed Post</option>
                  <option value="REEL">Facebook Reel</option>
                  <option value="STORY">Page Story</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[var(--text-muted)]">First Comment</span>
                <input
                  type="text"
                  value={String(value.firstComment ?? "")}
                  onChange={(e) => setField("firstComment", e.target.value)}
                  placeholder="Optional first comment..."
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5"
                />
              </label>
            </>
          )}
        </div>
      )}
    </div>
  );
}

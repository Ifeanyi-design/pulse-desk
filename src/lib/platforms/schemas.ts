import { z } from "zod";

/**
 * Single source of truth for EVERY native platform posting option.
 * Shared across:
 * 1. Composer UI (dynamically renders the Platform Settings Drawer)
 * 2. REST API & Remote MCP Server (`platforms://schemas` resource & tool validation)
 * 3. Publishing Worker (maps directly to official platform APIs)
 */

export const SocialPlatformEnum = z.enum([
  "LINKEDIN",
  "X",
  "INSTAGRAM",
  "FACEBOOK",
  "TIKTOK",
  "THREADS",
  "YOUTUBE_SHORTS",
  "BLUESKY",
]);

export type SocialPlatformType = z.infer<typeof SocialPlatformEnum>;

// ---------------------------------------------------------------------------
// LinkedIn (Posts API)
// ---------------------------------------------------------------------------
export const LinkedInOptionsSchema = z.object({
  postType: z.enum(["TEXT", "IMAGE", "MULTI_IMAGE", "DOCUMENT_CAROUSEL", "VIDEO", "POLL"]).default("TEXT"),
  visibility: z.enum(["PUBLIC", "CONNECTIONS"]).default("PUBLIC"),
  documentTitle: z.string().max(200).optional(), // Used for PDF/PPTX carousels
  poll: z
    .object({
      question: z.string().max(140),
      options: z.array(z.string().max(30)).min(2).max(4),
      duration: z.enum(["ONE_DAY", "THREE_DAYS", "ONE_WEEK", "TWO_WEEKS"]).default("ONE_WEEK"),
    })
    .optional(),
  disableLinkPreview: z.boolean().default(false),
  altTexts: z.record(z.string(), z.string().max(300)).optional(), // mediaAssetId -> altText
  firstComment: z.string().max(1250).optional(),
  firstCommentDelayMinutes: z.number().int().min(0).max(1440).default(0),
});

// ---------------------------------------------------------------------------
// X / Twitter (API v2)
// ---------------------------------------------------------------------------
export const XOptionsSchema = z.object({
  postType: z.enum(["SINGLE", "THREAD", "POLL"]).default("SINGLE"),
  replySettings: z
    .enum(["everyone", "following", "mentionedUsers", "subscribers", "verified"])
    .default("everyone"),
  poll: z
    .object({
      options: z.array(z.string().max(25)).min(2).max(4),
      durationMinutes: z.number().int().min(5).max(10080).default(1440),
    })
    .optional(),
  quoteTweetId: z.string().optional(),
  communityId: z.string().optional(),
  altTexts: z.record(z.string(), z.string().max(1000)).optional(),
  autoPlugText: z.string().max(280).optional(),
  autoPlugDelayMinutes: z.number().int().min(0).max(1440).default(30),
});

// ---------------------------------------------------------------------------
// Instagram (Graph API v27+)
// ---------------------------------------------------------------------------
export const InstagramOptionsSchema = z.object({
  mediaType: z.enum(["FEED", "CAROUSEL", "REELS", "STORIES"]).default("FEED"),
  shareToFeed: z.boolean().default(true), // Reels: show in main grid as well as Reels tab
  coverImageUrl: z.string().url().optional(),
  thumbOffsetMs: z.number().int().min(0).optional(),
  trialReel: z
    .object({
      enabled: z.boolean().default(false),
      graduationStrategy: z.enum(["MANUAL", "SS_PERFORMANCE"]).default("MANUAL"),
    })
    .optional(),
  locationId: z.string().optional(),
  collaborators: z.array(z.string().max(30)).max(3).default([]),
  userTags: z
    .array(
      z.object({
        username: z.string(),
        x: z.number().min(0).max(1),
        y: z.number().min(0).max(1),
      })
    )
    .max(20)
    .default([]),
  altText: z.string().max(1000).optional(),
  firstComment: z.string().max(2200).optional(),
});

// ---------------------------------------------------------------------------
// TikTok (Content Posting API v2)
// ---------------------------------------------------------------------------
export const TikTokOptionsSchema = z.object({
  postType: z.enum(["VIDEO", "PHOTO_CAROUSEL"]).default("VIDEO"),
  deliveryMode: z.enum(["DIRECT_POST", "INBOX_DRAFT"]).default("DIRECT_POST"),
  privacyLevel: z
    .enum(["PUBLIC_TO_EVERYONE", "MUTUAL_FOLLOW_FRIENDS", "FOLLOWER_OF_CREATOR", "SELF_ONLY"])
    .default("PUBLIC_TO_EVERYONE"),
  disableComment: z.boolean().default(false),
  disableDuet: z.boolean().default(false),
  disableStitch: z.boolean().default(false),
  videoCoverTimestampMs: z.number().int().min(0).default(0),
  brandOrganicToggle: z.boolean().default(false), // Promoting own brand
  brandContentToggle: z.boolean().default(false), // Paid third-party partnership
  autoAddMusic: z.boolean().default(false), // Photo posts
});

// ---------------------------------------------------------------------------
// Facebook Page (Graph API)
// ---------------------------------------------------------------------------
export const FacebookOptionsSchema = z.object({
  postType: z.enum(["FEED", "REEL", "STORY", "MULTI_IMAGE"]).default("FEED"),
  locationId: z.string().optional(),
  firstComment: z.string().max(8000).optional(),
  targetingCountries: z.array(z.string().length(2)).optional(),
  crosspostToInstagram: z.boolean().default(false),
});

// ---------------------------------------------------------------------------
// Threads (Meta Threads API)
// ---------------------------------------------------------------------------
export const ThreadsOptionsSchema = z.object({
  postType: z.enum(["SINGLE", "THREAD"]).default("SINGLE"),
  replyControl: z.enum(["everyone", "accounts_you_follow", "mentioned_only"]).default("everyone"),
  topicTag: z.string().max(50).optional(),
  isSpoilerMedia: z.boolean().default(false),
  altText: z.string().max(1000).optional(),
});

// ---------------------------------------------------------------------------
// YouTube Shorts (Data API v3)
// ---------------------------------------------------------------------------
export const YouTubeShortsOptionsSchema = z.object({
  title: z.string().min(1).max(100),
  description: z.string().max(5000).default(""),
  tags: z.array(z.string().max(30)).max(30).default([]),
  visibility: z.enum(["public", "unlisted", "private"]).default("public"),
  categoryId: z.string().default("22"), // People & Blogs
  madeForKids: z.boolean().default(false),
  notifySubscribers: z.boolean().default(true),
  pinnedComment: z.string().max(2000).optional(),
});

// ---------------------------------------------------------------------------
// Bluesky (AT Protocol)
// ---------------------------------------------------------------------------
export const BlueskyOptionsSchema = z.object({
  postType: z.enum(["SINGLE", "THREAD"]).default("SINGLE"),
  languages: z.array(z.string()).default(["en"]),
  threadgate: z.enum(["everyone", "mentioned", "following", "nobody"]).default("everyone"),
  contentLabels: z.array(z.enum(["sexual", "nudity", "graphic-media", "porn"])).default([]),
  altTexts: z.record(z.string(), z.string().max(1000)).optional(),
});

// ---------------------------------------------------------------------------
// Unified Platform Registry & Limits
// ---------------------------------------------------------------------------
export const PLATFORM_SPECS = {
  LINKEDIN: {
    label: "LinkedIn",
    maxChars: 3000,
    hookPreviewChars: 210,
    maxMediaItems: 9,
    maxVideoSizeMb: 5000,
    schema: LinkedInOptionsSchema,
  },
  X: {
    label: "X",
    maxChars: 280,
    hookPreviewChars: 280,
    maxMediaItems: 4,
    maxVideoSizeMb: 512,
    schema: XOptionsSchema,
  },
  INSTAGRAM: {
    label: "Instagram",
    maxChars: 2200,
    hookPreviewChars: 125,
    maxMediaItems: 20,
    maxVideoSizeMb: 100,
    schema: InstagramOptionsSchema,
  },
  TIKTOK: {
    label: "TikTok",
    maxChars: 2200,
    hookPreviewChars: 100,
    maxMediaItems: 35,
    maxVideoSizeMb: 4000,
    schema: TikTokOptionsSchema,
  },
  FACEBOOK: {
    label: "Facebook Page",
    maxChars: 63206,
    hookPreviewChars: 250,
    maxMediaItems: 10,
    maxVideoSizeMb: 4000,
    schema: FacebookOptionsSchema,
  },
  THREADS: {
    label: "Threads",
    maxChars: 500,
    hookPreviewChars: 500,
    maxMediaItems: 20,
    maxVideoSizeMb: 500,
    schema: ThreadsOptionsSchema,
  },
  YOUTUBE_SHORTS: {
    label: "YouTube Shorts",
    maxChars: 5000,
    hookPreviewChars: 100,
    maxMediaItems: 1,
    maxVideoSizeMb: 2048,
    schema: YouTubeShortsOptionsSchema,
  },
  BLUESKY: {
    label: "Bluesky",
    maxChars: 300,
    hookPreviewChars: 300,
    maxMediaItems: 4,
    maxVideoSizeMb: 100,
    schema: BlueskyOptionsSchema,
  },
} as const;

export function validatePlatformOptions(platform: SocialPlatformType, rawOptions: unknown) {
  const spec = PLATFORM_SPECS[platform];
  return spec.schema.parse(rawOptions ?? {});
}

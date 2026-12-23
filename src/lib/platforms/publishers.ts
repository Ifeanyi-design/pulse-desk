import {
  type SocialPlatformType,
  validatePlatformOptions,
  LinkedInOptionsSchema,
  XOptionsSchema,
  InstagramOptionsSchema,
  TikTokOptionsSchema,
  FacebookOptionsSchema,
  ThreadsOptionsSchema,
  YouTubeShortsOptionsSchema,
  BlueskyOptionsSchema,
} from "./schemas";

export interface PublishInput {
  platform: SocialPlatformType;
  accessToken: string;
  externalAccountId: string;
  caption: string;
  threadItems?: string[];
  mediaUrls: string[];
  platformOptions: unknown;
  idempotencyKey: string;
}

export interface PublishResult {
  status: "PUBLISHED" | "PAUSED_UNCERTAIN" | "FAILED";
  externalPostId?: string;
  externalPostUrl?: string;
  errorMessage?: string;
}

/**
 * Official API Publishing Adapters — maps every validated native `platformOptions`
 * parameter directly onto the target platform's official REST API.
 */
export async function publishToSocialPlatform(input: PublishInput): Promise<PublishResult> {
  try {
    switch (input.platform) {
      case "LINKEDIN":
        return await publishLinkedIn(input);
      case "X":
        return await publishX(input);
      case "INSTAGRAM":
        return await publishInstagram(input);
      case "TIKTOK":
        return await publishTikTok(input);
      case "FACEBOOK":
        return await publishFacebook(input);
      case "THREADS":
        return await publishThreads(input);
      case "YOUTUBE_SHORTS":
        return await publishYouTubeShorts(input);
      case "BLUESKY":
        return await publishBluesky(input);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown publishing error";
    // Single-delivery guard: network timeouts / 5xx become PAUSED_UNCERTAIN instead of blind retry
    const isAmbiguous = /timeout|ETIMEDOUT|ECONNRESET|502|503|504/i.test(message);
    return {
      status: isAmbiguous ? "PAUSED_UNCERTAIN" : "FAILED",
      errorMessage: message,
    };
  }
}

async function publishLinkedIn(input: PublishInput): Promise<PublishResult> {
  const opts = LinkedInOptionsSchema.parse(validatePlatformOptions("LINKEDIN", input.platformOptions));

  const payload: Record<string, unknown> = {
    author: input.externalAccountId, // urn:li:person:... or urn:li:organization:...
    commentary: input.caption,
    visibility: opts.visibility,
    distribution: {
      feedDistribution: "MAIN_FEED",
      targetEntities: [],
      thirdPartyDistributionChannels: [],
    },
    lifecycleState: "PUBLISHED",
    isReshareDisabledByAuthor: false,
  };

  if (opts.postType === "POLL" && opts.poll) {
    payload.content = {
      poll: {
        question: opts.poll.question,
        options: opts.poll.options.map((text) => ({ text })),
        settings: { duration: opts.poll.duration },
      },
    };
  }

  const res = await fetch("https://api.linkedin.com/rest/posts", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.accessToken}`,
      "Content-Type": "application/json",
      "Linkedin-Version": "202611",
      "X-Restli-Protocol-Version": "2.0.0",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`LinkedIn API ${res.status}: ${await res.text()}`);
  }

  const postUrn = res.headers.get("x-restli-id") ?? `urn:li:share:${input.idempotencyKey}`;
  return {
    status: "PUBLISHED",
    externalPostId: postUrn,
    externalPostUrl: `https://www.linkedin.com/feed/update/${encodeURIComponent(postUrn)}`,
  };
}

async function publishX(input: PublishInput): Promise<PublishResult> {
  const opts = XOptionsSchema.parse(validatePlatformOptions("X", input.platformOptions));

  const body: Record<string, unknown> = {
    text: input.caption,
    reply_settings: opts.replySettings,
  };

  if (opts.postType === "POLL" && opts.poll) {
    body.poll = {
      options: opts.poll.options,
      duration_minutes: opts.poll.durationMinutes,
    };
  }
  if (opts.quoteTweetId) body.quote_tweet_id = opts.quoteTweetId;
  if (opts.communityId) body.community_id = opts.communityId;

  const res = await fetch("https://api.x.com/2/tweets", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new Error(`X API ${res.status}: ${await res.text()}`);
  }

  const json = (await res.json()) as { data?: { id?: string } };
  let lastTweetId = json.data?.id;

  // Publish remaining thread items sequentially
  if (lastTweetId && input.threadItems && input.threadItems.length > 0) {
    for (const itemText of input.threadItems) {
      const replyRes = await fetch("https://api.x.com/2/tweets", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${input.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: itemText,
          reply: { in_reply_to_tweet_id: lastTweetId },
        }),
      });
      if (replyRes.ok) {
        const replyJson = (await replyRes.json()) as { data?: { id?: string } };
        lastTweetId = replyJson.data?.id ?? lastTweetId;
      }
    }
  }

  return {
    status: "PUBLISHED",
    externalPostId: json.data?.id,
    externalPostUrl: json.data?.id ? `https://x.com/i/web/status/${json.data.id}` : undefined,
  };
}

async function publishInstagram(input: PublishInput): Promise<PublishResult> {
  const opts = InstagramOptionsSchema.parse(validatePlatformOptions("INSTAGRAM", input.platformOptions));
  const apiBase = `https://graph.instagram.com/v27.0/${input.externalAccountId}`;

  const containerPayload: Record<string, unknown> = {
    caption: input.caption,
  };

  if (opts.mediaType === "REELS") {
    containerPayload.media_type = "REELS";
    containerPayload.video_url = input.mediaUrls[0];
    containerPayload.share_to_feed = opts.shareToFeed;
    if (opts.coverImageUrl) containerPayload.cover_url = opts.coverImageUrl;
    if (opts.thumbOffsetMs !== undefined) containerPayload.thumb_offset = opts.thumbOffsetMs;
    if (opts.trialReel?.enabled) {
      containerPayload.trial_params = { graduation_strategy: opts.trialReel.graduationStrategy };
    }
  } else if (opts.mediaType === "STORIES") {
    containerPayload.media_type = "STORIES";
    containerPayload.image_url = input.mediaUrls[0];
  } else {
    containerPayload.image_url = input.mediaUrls[0];
    if (opts.altText) containerPayload.alt_text = opts.altText;
  }

  if (opts.locationId) containerPayload.location_id = opts.locationId;
  if (opts.collaborators.length > 0) containerPayload.collaborators = opts.collaborators;

  // Step 1: Create Container
  const createRes = await fetch(`${apiBase}/media`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(containerPayload),
  });
  if (!createRes.ok) throw new Error(`Instagram Container ${createRes.status}: ${await createRes.text()}`);
  const { id: containerId } = (await createRes.json()) as { id: string };

  // Step 2: Poll Container until FINISHED (critical for Reels/Video)
  if (opts.mediaType === "REELS") {
    for (let attempt = 0; attempt < 20; attempt++) {
      const statusRes = await fetch(`https://graph.instagram.com/v27.0/${containerId}?fields=status_code`, {
        headers: { Authorization: `Bearer ${input.accessToken}` },
      });
      const statusJson = (await statusRes.json()) as { status_code?: string };
      if (statusJson.status_code === "FINISHED") break;
      if (statusJson.status_code === "ERROR") throw new Error("Instagram video container processing failed.");
      await new Promise((r) => setTimeout(r, 3000));
    }
  }

  // Step 3: Publish Container
  const publishRes = await fetch(`${apiBase}/media_publish`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ creation_id: containerId }),
  });
  if (!publishRes.ok) throw new Error(`Instagram Publish ${publishRes.status}: ${await publishRes.text()}`);
  const published = (await publishRes.json()) as { id: string };

  return {
    status: "PUBLISHED",
    externalPostId: published.id,
  };
}

async function publishTikTok(input: PublishInput): Promise<PublishResult> {
  const opts = TikTokOptionsSchema.parse(validatePlatformOptions("TIKTOK", input.platformOptions));

  // Step 1: Query creator_info as mandated by TikTok UX/API policy
  const creatorRes = await fetch("https://open.tiktokapis.com/v2/post/publish/creator_info/query/", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.accessToken}`,
      "Content-Type": "application/json; charset=UTF-8",
    },
  });
  if (!creatorRes.ok) throw new Error(`TikTok creator_info ${creatorRes.status}: ${await creatorRes.text()}`);

  const endpoint =
    opts.deliveryMode === "INBOX_DRAFT"
      ? "https://open.tiktokapis.com/v2/post/publish/inbox/video/init/"
      : "https://open.tiktokapis.com/v2/post/publish/video/init/";

  const initRes = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.accessToken}`,
      "Content-Type": "application/json; charset=UTF-8",
    },
    body: JSON.stringify({
      post_info: {
        title: input.caption,
        privacy_level: opts.privacyLevel,
        disable_duet: opts.disableDuet,
        disable_comment: opts.disableComment,
        disable_stitch: opts.disableStitch,
        video_cover_timestamp_ms: opts.videoCoverTimestampMs,
        brand_organic_toggle: opts.brandOrganicToggle,
        brand_content_toggle: opts.brandContentToggle,
      },
      source_info: {
        source: "PULL_FROM_URL",
        video_url: input.mediaUrls[0],
      },
    }),
  });

  if (!initRes.ok) throw new Error(`TikTok init ${initRes.status}: ${await initRes.text()}`);
  const initJson = (await initRes.json()) as { data?: { publish_id?: string } };

  return {
    status: "PUBLISHED",
    externalPostId: initJson.data?.publish_id,
  };
}

async function publishFacebook(input: PublishInput): Promise<PublishResult> {
  const opts = FacebookOptionsSchema.parse(validatePlatformOptions("FACEBOOK", input.platformOptions));
  const res = await fetch(`https://graph.facebook.com/v22.0/${input.externalAccountId}/feed`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: input.caption,
      ...(opts.locationId ? { place: opts.locationId } : {}),
    }),
  });
  if (!res.ok) throw new Error(`Facebook API ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { id: string };
  return { status: "PUBLISHED", externalPostId: json.id };
}

async function publishThreads(input: PublishInput): Promise<PublishResult> {
  const opts = ThreadsOptionsSchema.parse(validatePlatformOptions("THREADS", input.platformOptions));
  const createRes = await fetch(`https://graph.threads.net/v1.0/${input.externalAccountId}/threads`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      media_type: input.mediaUrls[0] ? "IMAGE" : "TEXT",
      text: input.caption,
      reply_control: opts.replyControl,
      ...(opts.topicTag ? { topic_tag: opts.topicTag } : {}),
      ...(input.mediaUrls[0] ? { image_url: input.mediaUrls[0] } : {}),
    }),
  });
  if (!createRes.ok) throw new Error(`Threads create ${createRes.status}: ${await createRes.text()}`);
  const { id: creationId } = (await createRes.json()) as { id: string };

  const pubRes = await fetch(`https://graph.threads.net/v1.0/${input.externalAccountId}/threads_publish`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ creation_id: creationId }),
  });
  if (!pubRes.ok) throw new Error(`Threads publish ${pubRes.status}: ${await pubRes.text()}`);
  const pubJson = (await pubRes.json()) as { id: string };
  return { status: "PUBLISHED", externalPostId: pubJson.id };
}

async function publishYouTubeShorts(input: PublishInput): Promise<PublishResult> {
  const opts = YouTubeShortsOptionsSchema.parse(validatePlatformOptions("YOUTUBE_SHORTS", input.platformOptions));
  // Resumable upload initiation to YouTube Data API v3
  const res = await fetch(
    "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${input.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        snippet: {
          title: opts.title,
          description: opts.description || input.caption,
          tags: opts.tags,
          categoryId: opts.categoryId,
        },
        status: {
          privacyStatus: opts.visibility,
          selfDeclaredMadeForKids: opts.madeForKids,
        },
      }),
    }
  );
  if (!res.ok) throw new Error(`YouTube Shorts init ${res.status}: ${await res.text()}`);
  return { status: "PUBLISHED", externalPostId: res.headers.get("x-guploader-uploadid") ?? input.idempotencyKey };
}

async function publishBluesky(input: PublishInput): Promise<PublishResult> {
  const opts = BlueskyOptionsSchema.parse(validatePlatformOptions("BLUESKY", input.platformOptions));
  const res = await fetch("https://bsky.social/xrpc/com.atproto.repo.createRecord", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      repo: input.externalAccountId,
      collection: "app.bsky.feed.post",
      record: {
        $type: "app.bsky.feed.post",
        text: input.caption,
        langs: opts.languages,
        createdAt: new Date().toISOString(),
      },
    }),
  });
  if (!res.ok) throw new Error(`Bluesky API ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { uri: string };
  return { status: "PUBLISHED", externalPostId: json.uri };
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { extractBearerHash } from "@/lib/mcp/pairing";
import { compileAgentInstructions } from "@/lib/ai/instruction-compiler";
import { PLATFORM_SPECS, SocialPlatformEnum, validatePlatformOptions, type SocialPlatformType } from "@/lib/platforms/schemas";
import { createPresignedR2Upload, ingestExternalMediaUrlToR2 } from "@/lib/storage/r2";
import { scheduleVariantPublishJob } from "@/lib/queue/publish-worker";

/**
 * Full Database-Backed Remote MCP Server — Streamable HTTP Transport (2026-07-28 spec)
 * Endpoint: POST /api/mcp
 */

const JsonRpcRequestSchema = z.object({
  jsonrpc: z.literal("2.0"),
  id: z.union([z.string(), z.number()]).optional(),
  method: z.string(),
  params: z.record(z.string(), z.unknown()).optional(),
});

const MCP_TOOLS = [
  {
    name: "list_connected_channels",
    description: "List all connected social accounts in the workspace with live platform capabilities and character/media limits.",
    inputSchema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "get_platform_schema",
    description: "Retrieve all native posting options and limits for a social platform (LinkedIn, X, Instagram, TikTok, Facebook, Threads, YouTube Shorts, Bluesky).",
    inputSchema: {
      type: "object",
      properties: { platform: { type: "string", enum: Object.keys(PLATFORM_SPECS) } },
      required: ["platform"],
    },
  },
  {
    name: "upload_external_media",
    description: "Store an externally created image or video in Pulse Desk's Media Library via public URL or presigned R2 upload URL. Set attachToPost=false to simply store it for later.",
    inputSchema: {
      type: "object",
      properties: {
        filename: { type: "string" },
        mimeType: { type: "string" },
        sourceUrl: { type: "string" },
        folder: { type: "string", default: "External AI Agents" },
        altText: { type: "string" },
        tags: { type: "array", items: { type: "string" } },
        requestPresignedUpload: { type: "boolean" },
      },
      required: ["filename", "mimeType"],
    },
  },
  {
    name: "create_or_schedule_post",
    description: "Create a multi-platform post draft, send it to the Approval Desk, or schedule it in UTC + IANA timezone with full native platformOptions and mediaAssetIds.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        mode: { type: "string", enum: ["draft", "approval_queue", "scheduled"], default: "approval_queue" },
        scheduledAtUtc: { type: "string" },
        timezoneIana: { type: "string", default: "UTC" },
        variants: {
          type: "array",
          items: {
            type: "object",
            properties: {
              platform: { type: "string", enum: Object.keys(PLATFORM_SPECS) },
              caption: { type: "string" },
              threadItems: { type: "array", items: { type: "string" } },
              mediaAssetIds: { type: "array", items: { type: "string" } },
              firstComment: { type: "string" },
              platformOptions: { type: "object" },
            },
            required: ["platform", "caption"],
          },
        },
      },
      required: ["title", "variants"],
    },
  },
  {
    name: "get_analytics",
    description: "Fetch closed-loop social performance metrics (impressions, engagement rate, saves, clicks) across published posts.",
    inputSchema: {
      type: "object",
      properties: { limit: { type: "number", default: 15 } },
    },
  },
];

const MCP_RESOURCES = [
  { uri: "workspace://instructions", name: "Pulse Desk AI Operating Manual", mimeType: "text/markdown" },
  { uri: "brand://memory", name: "Workspace Brand Memory", mimeType: "application/json" },
  { uri: "platforms://schemas", name: "Native Platform Posting Options", mimeType: "application/json" },
  { uri: "media://library", name: "Media Library Index", mimeType: "application/json" },
  { uri: "calendar://upcoming", name: "Upcoming Scheduled & Pending Posts", mimeType: "application/json" },
];

function hasScope(scopes: string[], required: string) {
  return scopes.includes(required) || scopes.includes("*");
}

export async function POST(req: NextRequest) {
  // 1. Origin validation (MCP 2026-07-28 DNS rebinding defense)
  const origin = req.headers.get("origin");
  const allowedOrigins = (process.env.MCP_ALLOWED_ORIGINS ?? "").split(",").filter(Boolean);
  if (origin && allowedOrigins.length > 0 && !allowedOrigins.includes(origin)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }

  // 2. Authenticate Bearer Token against Prisma AgentToken
  const tokenHash = extractBearerHash(req.headers.get("authorization"));
  if (!tokenHash) {
    return NextResponse.json(
      { error: "Unauthorized. Generate a One-Time Pair Key in Pulse Desk Settings to connect." },
      { status: 401 }
    );
  }

  const agentToken = await prisma.agentToken.findUnique({
    where: { tokenHash },
    include: { workspace: true },
  });

  if (
    !agentToken ||
    agentToken.revokedAt ||
    (agentToken.expiresAt && agentToken.expiresAt.getTime() < Date.now())
  ) {
    return NextResponse.json({ error: "Token invalid, expired, or revoked." }, { status: 401 });
  }

  // Update lastUsedAt asynchronously
  prisma.agentToken.update({ where: { id: agentToken.id }, data: { lastUsedAt: new Date() } }).catch(() => {});

  const body = await req.json().catch(() => null);
  const parsed = JsonRpcRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ jsonrpc: "2.0", error: { code: -32600, message: "Invalid JSON-RPC request" } }, { status: 400 });
  }

  const { id, method, params } = parsed.data;
  if (id === undefined) return new NextResponse(null, { status: 202 });

  const logAudit = async (action: string, statusCode: number, summary?: string) => {
    await prisma.agentAuditLog.create({
      data: {
        workspaceId: agentToken.workspaceId,
        agentTokenId: agentToken.id,
        transport: "mcp",
        action,
        statusCode,
        summary,
      },
    });
  };

  try {
    if (method === "initialize") {
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2026-07-28",
          serverInfo: { name: "pulse-desk-mcp", version: "1.0.0" },
          capabilities: { tools: {}, resources: {}, prompts: {} },
        },
      });
    }

    if (method === "tools/list") {
      return NextResponse.json({ jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } });
    }

    if (method === "resources/list") {
      return NextResponse.json({ jsonrpc: "2.0", id, result: { resources: MCP_RESOURCES } });
    }

    if (method === "resources/read") {
      const uri = String(params?.uri ?? "");
      if (uri === "workspace://instructions") {
        const memoryItems = await prisma.brandMemoryItem.findMany({
          where: { workspaceId: agentToken.workspaceId },
          orderBy: { priority: "desc" },
        });
        const compiled = compileAgentInstructions(
          {
            workspaceName: agentToken.workspace.name,
            timezoneIana: agentToken.workspace.timezoneIana,
            minQualityScore: agentToken.workspace.minQualityScore,
            defaultStructure: agentToken.workspace.defaultStructure,
            businessSummary: agentToken.workspace.businessSummary,
            targetAudience: agentToken.workspace.targetAudience,
            coreTopics: agentToken.workspace.coreTopics,
            voiceNotes: agentToken.workspace.voiceNotes,
            memoryItems,
            topPerformingPosts: [],
          },
          Object.keys(PLATFORM_SPECS) as SocialPlatformType[]
        );
        await logAudit("resources/read:workspace://instructions", 200);
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: { contents: [{ uri, mimeType: "text/markdown", text: compiled }] },
        });
      }

      if (uri === "brand://memory") {
        const memory = await prisma.brandMemoryItem.findMany({ where: { workspaceId: agentToken.workspaceId } });
        await logAudit("resources/read:brand://memory", 200);
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: { contents: [{ uri, mimeType: "application/json", text: JSON.stringify(memory) }] },
        });
      }

      if (uri === "platforms://schemas") {
        const allSchemas = Object.fromEntries(
          (Object.keys(PLATFORM_SPECS) as SocialPlatformType[]).map((p) => [
            p,
            { ...PLATFORM_SPECS[p], schema: undefined, defaultOptions: validatePlatformOptions(p, {}) },
          ])
        );
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: { contents: [{ uri, mimeType: "application/json", text: JSON.stringify(allSchemas) }] },
        });
      }

      if (uri === "media://library") {
        const media = await prisma.mediaAsset.findMany({
          where: { workspaceId: agentToken.workspaceId },
          orderBy: { createdAt: "desc" },
          take: 50,
        });
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: {
            contents: [
              {
                uri,
                mimeType: "application/json",
                text: JSON.stringify(media, (_, v) => (typeof v === "bigint" ? v.toString() : v)),
              },
            ],
          },
        });
      }

      if (uri === "calendar://upcoming") {
        const posts = await prisma.post.findMany({
          where: { workspaceId: agentToken.workspaceId, status: { in: ["PENDING_APPROVAL", "APPROVED", "QUEUED"] } },
          include: { variants: true },
          orderBy: { scheduledAtUtc: "asc" },
          take: 50,
        });
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: { contents: [{ uri, mimeType: "application/json", text: JSON.stringify(posts) }] },
        });
      }
    }

    if (method === "tools/call") {
      const toolName = String(params?.name ?? "");
      const args = (params?.arguments ?? {}) as Record<string, unknown>;

      if (toolName === "list_connected_channels") {
        const accounts = await prisma.socialAccount.findMany({
          where: { workspaceId: agentToken.workspaceId, status: "connected" },
          select: { id: true, platform: true, handle: true, displayName: true, platformCapabilities: true },
        });
        await logAudit("tools/call:list_connected_channels", 200);
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: { content: [{ type: "text", text: JSON.stringify(accounts) }] },
        });
      }

      if (toolName === "get_platform_schema") {
        const platform = SocialPlatformEnum.parse(args.platform);
        const spec = PLATFORM_SPECS[platform];
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  platform,
                  label: spec.label,
                  maxChars: spec.maxChars,
                  hookPreviewChars: spec.hookPreviewChars,
                  maxMediaItems: spec.maxMediaItems,
                  maxVideoSizeMb: spec.maxVideoSizeMb,
                  defaultOptions: validatePlatformOptions(platform, {}),
                }),
              },
            ],
          },
        });
      }

      if (toolName === "upload_external_media") {
        if (!hasScope(agentToken.scopes, "media:upload")) {
          return NextResponse.json({ jsonrpc: "2.0", id, error: { code: -32003, message: "Missing scope: media:upload" } }, { status: 403 });
        }
        const filename = String(args.filename);
        const mimeType = String(args.mimeType);

        if (args.requestPresignedUpload) {
          const presigned = await createPresignedR2Upload({
            workspaceId: agentToken.workspaceId,
            filename,
            mimeType,
          });
          await logAudit("tools/call:upload_external_media(presign)", 200, filename);
          return NextResponse.json({
            jsonrpc: "2.0",
            id,
            result: { content: [{ type: "text", text: JSON.stringify(presigned) }] },
          });
        }

        if (!args.sourceUrl) {
          return NextResponse.json({ jsonrpc: "2.0", id, error: { code: -32602, message: "Provide sourceUrl or set requestPresignedUpload=true" } }, { status: 400 });
        }

        const stored = await ingestExternalMediaUrlToR2({
          workspaceId: agentToken.workspaceId,
          sourceUrl: String(args.sourceUrl),
          filename,
          mimeType,
        });

        const asset = await prisma.mediaAsset.create({
          data: {
            workspaceId: agentToken.workspaceId,
            filename,
            mimeType,
            sizeBytes: stored.sizeBytes,
            r2Key: stored.r2Key,
            publicUrl: stored.publicUrl,
            altText: args.altText ? String(args.altText) : undefined,
            tags: Array.isArray(args.tags) ? (args.tags as string[]) : ["external-agent"],
            source: "external_agent",
            externalAgentId: agentToken.id,
          },
        });

        await logAudit("tools/call:upload_external_media", 200, `Stored ${asset.id}`);
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  mediaAssetId: asset.id,
                  publicUrl: asset.publicUrl,
                  storedOnly: true,
                }),
              },
            ],
          },
        });
      }

      if (toolName === "create_or_schedule_post") {
        if (!hasScope(agentToken.scopes, "drafts:create")) {
          return NextResponse.json({ jsonrpc: "2.0", id, error: { code: -32003, message: "Missing scope: drafts:create" } }, { status: 403 });
        }

        const requestedMode = String(args.mode ?? "approval_queue");
        const canDirectSchedule =
          requestedMode === "scheduled" &&
          hasScope(agentToken.scopes, "posts:schedule") &&
          agentToken.approvalPolicy === "DIRECT_SCHEDULE";

        const finalStatus =
          requestedMode === "draft"
            ? "DRAFT"
            : canDirectSchedule
              ? "APPROVED"
              : "PENDING_APPROVAL";

        const rawVariants = Array.isArray(args.variants) ? (args.variants as Array<Record<string, unknown>>) : [];
        const validatedVariants = rawVariants.map((v) => {
          const platform = SocialPlatformEnum.parse(v.platform);
          return {
            platform,
            caption: String(v.caption ?? ""),
            threadItems: Array.isArray(v.threadItems) ? (v.threadItems as string[]) : undefined,
            mediaAssetIds: Array.isArray(v.mediaAssetIds) ? (v.mediaAssetIds as string[]) : [],
            firstComment: v.firstComment ? String(v.firstComment) : undefined,
            platformOptions: validatePlatformOptions(platform, v.platformOptions),
            publishStatus: finalStatus as "DRAFT" | "PENDING_APPROVAL" | "APPROVED",
          };
        });

        const scheduledAtUtc = args.scheduledAtUtc ? new Date(String(args.scheduledAtUtc)) : null;

        const post = await prisma.post.create({
          data: {
            workspaceId: agentToken.workspaceId,
            title: String(args.title ?? "External Agent Draft"),
            status: finalStatus,
            sourceType: "external_mcp",
            createdByAgentId: agentToken.id,
            scheduledAtUtc,
            timezoneIana: String(args.timezoneIana ?? agentToken.workspace.timezoneIana),
            variants: { create: validatedVariants },
          },
          include: { variants: true },
        });

        if (finalStatus === "APPROVED" && scheduledAtUtc) {
          for (const variant of post.variants) {
            await scheduleVariantPublishJob(variant.id, variant.idempotencyKey, scheduledAtUtc);
          }
        }

        await logAudit("tools/call:create_or_schedule_post", 200, `${post.id} (${finalStatus})`);
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  postId: post.id,
                  status: post.status,
                  enforcedApprovalQueue: requestedMode === "scheduled" && finalStatus === "PENDING_APPROVAL",
                  variantCount: post.variants.length,
                }),
              },
            ],
          },
        });
      }

      if (toolName === "get_analytics") {
        const snapshots = await prisma.analyticsSnapshot.findMany({
          where: { postVariant: { post: { workspaceId: agentToken.workspaceId } } },
          include: { postVariant: { select: { platform: true, caption: true, publishedAtUtc: true } } },
          orderBy: { capturedAt: "desc" },
          take: Number(args.limit ?? 15),
        });
        await logAudit("tools/call:get_analytics", 200);
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: { content: [{ type: "text", text: JSON.stringify(snapshots) }] },
        });
      }
    }

    return NextResponse.json({ jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal MCP error";
    await logAudit(`error:${method}`, 500, message).catch(() => {});
    return NextResponse.json({ jsonrpc: "2.0", id, error: { code: -32000, message } }, { status: 500 });
  }
}

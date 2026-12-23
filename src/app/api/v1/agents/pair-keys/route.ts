import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AGENT_SCOPES, buildOneTimePairKey } from "@/lib/mcp/pairing";

const CreatePairKeySchema = z.object({
  workspaceId: z.string().min(1),
  userId: z.string().min(1),
  label: z.string().min(2).max(80),
  requestedScopes: z.array(z.enum(AGENT_SCOPES)).optional(),
  ttlMinutes: z.number().int().min(1).max(60).default(10),
});

/**
 * GET /api/v1/agents/pair-keys?workspaceId=...
 * Lists active paired external AI agents, pending one-time pair keys, and recent audit logs.
 */
export async function GET(req: NextRequest) {
  const workspaceId = req.nextUrl.searchParams.get("workspaceId");
  if (!workspaceId) {
    return NextResponse.json({ error: "workspaceId query param is required" }, { status: 400 });
  }

  const [tokens, pairKeys, auditLogs] = await Promise.all([
    prisma.agentToken.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        agentName: true,
        agentVendor: true,
        tokenPrefix: true,
        scopes: true,
        approvalPolicy: true,
        expiresAt: true,
        revokedAt: true,
        lastUsedAt: true,
        createdAt: true,
      },
    }),
    prisma.mcpPairKey.findMany({
      where: { workspaceId, redeemedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
      select: { id: true, label: true, keyPrefix: true, requestedScopes: true, expiresAt: true, createdAt: true },
    }),
    prisma.agentAuditLog.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  return NextResponse.json({ tokens, pendingPairKeys: pairKeys, auditLogs });
}

/**
 * POST /api/v1/agents/pair-keys
 * Generates a single-use, short-lived One-Time Pair Key for Claude, ChatGPT, or any external AI agent.
 */
export async function POST(req: NextRequest) {
  const json = await req.json().catch(() => null);
  const parsed = CreatePairKeySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 });
  }

  const generated = buildOneTimePairKey(parsed.data);
  const saved = await prisma.mcpPairKey.create({
    data: generated.dbRecord,
    select: { id: true, label: true, keyPrefix: true, requestedScopes: true, expiresAt: true },
  });

  return NextResponse.json({
    pairKey: generated.oneTimePairKey, // Displayed ONCE to copy into Claude/ChatGPT
    record: saved,
    pairEndpoint: `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/api/v1/agents/pair`,
    mcpEndpoint: `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/api/mcp`,
  });
}

/**
 * DELETE /api/v1/agents/pair-keys?tokenId=...
 * Immediately revokes an active paired agent token.
 */
export async function DELETE(req: NextRequest) {
  const tokenId = req.nextUrl.searchParams.get("tokenId");
  if (!tokenId) {
    return NextResponse.json({ error: "tokenId query param is required" }, { status: 400 });
  }

  await prisma.agentToken.update({
    where: { id: tokenId },
    data: { revokedAt: new Date() },
  });

  return NextResponse.json({ revoked: true, tokenId });
}

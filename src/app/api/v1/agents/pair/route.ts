import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { AGENT_SCOPES, buildPairedAgentToken, type AgentScope } from "@/lib/mcp/pairing";
import { hashToken } from "@/lib/security/crypto";

const RedeemPairKeySchema = z.object({
  pairKey: z.string().startsWith("pdpair_"),
  agentName: z.string().min(2).max(80),
  agentVendor: z.enum(["claude", "chatgpt", "cursor", "vscode", "custom"]).default("custom"),
  expiryPreset: z.enum(["7d", "30d", "90d", "never", "custom"]).default("never"),
  customExpiryIso: z.string().datetime().optional(),
  approvalPolicy: z
    .enum(["ALWAYS_APPROVAL_QUEUE", "AUTO_ABOVE_QUALITY", "DIRECT_SCHEDULE"])
    .default("ALWAYS_APPROVAL_QUEUE"),
  scopes: z.array(z.enum(AGENT_SCOPES)).optional(),
});

/**
 * POST /api/v1/agents/pair
 * Atomically burns a One-Time Pair Key inside a DB transaction and issues a scoped Bearer token
 * with either a user-selected expiry date or `Never expire` (`expiresAt: null`).
 */
export async function POST(req: NextRequest) {
  const json = await req.json().catch(() => null);
  const parsed = RedeemPairKeySchema.safeParse(json);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid pairing payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const pairKeyHash = hashToken(parsed.data.pairKey);

  try {
    const result = await prisma.$transaction(async (tx) => {
      const record = await tx.mcpPairKey.findUnique({ where: { keyHash: pairKeyHash } });

      if (!record) {
        throw new Error("PAIR_KEY_INVALID");
      }
      if (record.redeemedAt) {
        throw new Error("PAIR_KEY_ALREADY_USED");
      }
      if (record.expiresAt.getTime() < Date.now()) {
        throw new Error("PAIR_KEY_EXPIRED");
      }

      // Burn the one-time key immediately
      await tx.mcpPairKey.update({
        where: { id: record.id },
        data: {
          redeemedAt: new Date(),
          redeemedByClient: `${parsed.data.agentVendor}:${parsed.data.agentName}`,
        },
      });

      const grantedScopes = (
        parsed.data.scopes?.length ? parsed.data.scopes : record.requestedScopes
      ) as AgentScope[];

      const issued = buildPairedAgentToken({
        workspaceId: record.workspaceId,
        userId: record.createdByUserId,
        agentName: parsed.data.agentName,
        agentVendor: parsed.data.agentVendor,
        scopes: grantedScopes,
        expiryPreset: parsed.data.expiryPreset,
        customExpiryIso: parsed.data.customExpiryIso,
        approvalPolicy: parsed.data.approvalPolicy,
      });

      const savedToken = await tx.agentToken.create({
        data: issued.dbRecord,
      });

      return { issued, savedToken };
    });

    return NextResponse.json({
      paired: true,
      pairKeyBurned: true,
      agentTokenId: result.savedToken.id,
      mcpEndpoint: `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/api/mcp`,
      bearerToken: result.issued.bearerToken,
      expiresAt: result.savedToken.expiresAt ? result.savedToken.expiresAt.toISOString() : "NEVER",
      scopes: result.savedToken.scopes,
      approvalPolicy: result.savedToken.approvalPolicy,
    });
  } catch (err) {
    const code = err instanceof Error ? err.message : "PAIRING_FAILED";
    const status = code === "PAIR_KEY_INVALID" ? 404 : code.startsWith("PAIR_KEY_") ? 410 : 500;
    return NextResponse.json({ error: code }, { status });
  }
}

import { generatePrefixedSecret, hashToken } from "@/lib/security/crypto";

export type TokenExpiryPreset = "7d" | "30d" | "90d" | "never" | "custom";

export const AGENT_SCOPES = [
  "brand:read",
  "media:read",
  "media:upload",
  "drafts:create",
  "posts:schedule",
  "posts:publish_direct",
  "analytics:read",
  "inbox:read",
] as const;

export type AgentScope = (typeof AGENT_SCOPES)[number];

/**
 * Step 1: Generate a short-lived (10 min), single-use Pair Key for an external AI agent
 * (Claude Desktop/Web, ChatGPT, Cursor, or custom agent).
 */
export function buildOneTimePairKey(params: {
  workspaceId: string;
  userId: string;
  label: string;
  requestedScopes?: AgentScope[];
  ttlMinutes?: number;
}) {
  const { fullSecret, displayPrefix, hash } = generatePrefixedSecret("pdpair", 24);
  const ttlMs = (params.ttlMinutes ?? 10) * 60 * 1000;

  return {
    /** Shown ONCE to the user in Settings -> Connected AI Agents */
    oneTimePairKey: fullSecret,
    dbRecord: {
      workspaceId: params.workspaceId,
      createdByUserId: params.userId,
      label: params.label,
      keyPrefix: displayPrefix,
      keyHash: hash,
      requestedScopes: params.requestedScopes ?? [
        "brand:read",
        "media:read",
        "media:upload",
        "drafts:create",
        "posts:schedule",
      ],
      expiresAt: new Date(Date.now() + ttlMs),
    },
  };
}

/**
 * Resolves user-selected post-pairing expiration policy.
 * Returning `null` means the paired agent token NEVER expires until manually revoked.
 */
export function resolveExpiryDate(preset: TokenExpiryPreset, customIso?: string): Date | null {
  if (preset === "never") return null;
  if (preset === "custom") {
    if (!customIso) throw new Error("customIso date is required when preset is 'custom'.");
    const parsed = new Date(customIso);
    if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
      throw new Error("Custom expiry date must be a valid future ISO timestamp.");
    }
    return parsed;
  }

  const days = preset === "7d" ? 7 : preset === "30d" ? 30 : 90;
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

/**
 * Step 2: Issue a persistent scoped Bearer token after burning the One-Time Pair Key.
 */
export function buildPairedAgentToken(params: {
  workspaceId: string;
  userId: string;
  agentName: string;
  agentVendor?: string;
  scopes: AgentScope[];
  expiryPreset: TokenExpiryPreset;
  customExpiryIso?: string;
  approvalPolicy?: "ALWAYS_APPROVAL_QUEUE" | "AUTO_ABOVE_QUALITY" | "DIRECT_SCHEDULE";
}) {
  const { fullSecret, displayPrefix, hash } = generatePrefixedSecret("pdtok", 32);
  const expiresAt = resolveExpiryDate(params.expiryPreset, params.customExpiryIso);

  return {
    /** Returned ONCE to the external agent upon pairing completion */
    bearerToken: fullSecret,
    dbRecord: {
      workspaceId: params.workspaceId,
      createdByUserId: params.userId,
      agentName: params.agentName,
      agentVendor: params.agentVendor ?? "custom",
      tokenPrefix: displayPrefix,
      tokenHash: hash,
      scopes: params.scopes,
      approvalPolicy: params.approvalPolicy ?? "ALWAYS_APPROVAL_QUEUE",
      expiresAt, // null === Never expire
    },
  };
}

/**
 * Helper to hash an incoming `Authorization: Bearer pdtok_...` header for constant-time DB lookup.
 */
export function extractBearerHash(authHeader: string | null): string | null {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const raw = authHeader.slice("Bearer ".length).trim();
  if (!raw.startsWith("pdtok_")) return null;
  return hashToken(raw);
}

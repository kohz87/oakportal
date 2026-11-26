// The one sanctioned raw read of AgentToken (eslint.config.mjs must list this file, and CONTRACTS.md section 2 must name it):
// an MCP call carries no workspace, so the token is found by its hash here, and returns ids and the scopes only. Everything after this (membership, lastUsedAt, tools, audit) goes through
// ctxForMembership or getScopedDb. The clear token is never passed in: the caller hashes it first.
import { db } from "@/lib/db/client";

export interface AgentTokenRow {
  id: string;
  workspaceId: string;
  name: string;
  scopes: string[];
  createdById: string;
  revokedAt: Date | null;
  expiresAt: Date | null;
  /** The creator's account status: only an ACTIVE person's tokens work, as for a staff session. */
  creatorStatus: string;
}

export async function resolveAgentToken(tokenHash: string): Promise<AgentTokenRow | null> {
  const row = await db.agentToken.findUnique({
    where: { tokenHash },
    select: {
      id: true, workspaceId: true, name: true, scopes: true, createdById: true, revokedAt: true, expiresAt: true,
      createdBy: { select: { status: true } },
    },
  });
  if (!row) return null;
  const { createdBy, ...token } = row;
  return { ...token, creatorStatus: createdBy.status };
}

// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import type { Prisma } from "@/generated/prisma/client";

export interface RevokeMemberTokensResult {
  revokedTokens: number;
  scoreDisconnected: boolean;
}

// Revokes the active agent tokens this person created in the workspace. When a Score connection used one of
// them, that connection is disconnected in the same transaction. Run it inside the caller's transaction.
export async function revokeMemberAgentTokens(
  tx: Prisma.TransactionClient,
  workspaceId: string,
  userId: string,
): Promise<RevokeMemberTokensResult> {
  const active = await tx.agentToken.findMany({
    where: { workspaceId, createdById: userId, revokedAt: null },
    select: { id: true },
  });
  if (active.length === 0) return { revokedTokens: 0, scoreDisconnected: false };
  const ids = active.map((token) => token.id);
  const revoked = await tx.agentToken.updateMany({
    where: { workspaceId, id: { in: ids }, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  const score = await tx.scoreConnection.updateMany({
    where: { workspaceId, tokenId: { in: ids } },
    data: { status: "DISCONNECTED", tokenId: null, connectedAt: null },
  });
  return { revokedTokens: revoked.count, scoreDisconnected: score.count > 0 };
}

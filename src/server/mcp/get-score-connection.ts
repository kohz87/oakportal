import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// The Score connection for the page: its address, status and the prefix of its token. Never the token itself.
// Relations are not selected here (the scoped client refuses them); the token is read by its id.
export async function getScoreConnection(ctx: Ctx) {
  await requirePermission(ctx, "mcp", "read");
  const scoped = getScopedDb(ctx);
  const connection = await scoped.scoreConnection.findFirst({
    where: {},
    select: { id: true, baseUrl: true, status: true, connectedAt: true, tokenId: true },
  });
  if (!connection) return null;
  const token = connection.tokenId
    ? await scoped.agentToken.findFirst({
        where: { id: connection.tokenId },
        select: { id: true, tokenPrefix: true, revokedAt: true },
      })
    : null;
  return {
    id: connection.id,
    baseUrl: connection.baseUrl,
    status: connection.status,
    connectedAt: connection.connectedAt,
    token,
  };
}

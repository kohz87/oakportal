import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { writeAudit } from "@/lib/audit/write-audit";
import { requirePermission } from "@/lib/permissions/require-permission";
import { assertMcpPerson } from "./assert-mcp-person";

// Disconnects Score and revokes the token it used. Nothing happens when Score is not connected.
export async function disconnectScore(ctx: Ctx) {
  assertMcpPerson(ctx);
  await requirePermission(ctx, "mcp", "update");
  const scoped = getScopedDb(ctx);
  const existing = await scoped.scoreConnection.findFirst({
    where: { status: "CONNECTED" },
    select: { id: true, tokenId: true },
  });
  if (!existing) return { disconnected: false };
  await scoped.$transaction(async (tx) => {
    await tx.scoreConnection.update({
      where: { id: existing.id },
      data: { status: "DISCONNECTED", tokenId: null, connectedAt: null },
    });
    if (existing.tokenId) {
      await tx.agentToken.updateMany({
        where: { id: existing.tokenId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    await writeAudit(tx, ctx, {
      action: "SCORE_DISCONNECTED",
      resource: "mcp",
      resourceId: existing.id,
      summary: "Disconnected Score",
    });
  });
  return { disconnected: true };
}

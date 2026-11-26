import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// Entry counts since a moment: all, through MCP, and from client links (signing and forms).
export async function countAuditStats(ctx: Ctx, since: Date) {
  await requirePermission(ctx, "audit", "read");
  const groups = await getScopedDb(ctx).auditLog.groupBy({
    by: ["channel"],
    where: { at: { gte: since } },
    _count: { _all: true },
  });
  const countOf = (channel: string) => groups.find((g) => g.channel === channel)?._count._all ?? 0;
  return {
    total: groups.reduce((sum, g) => sum + g._count._all, 0),
    mcp: countOf("MCP"),
    clientLink: countOf("CLIENT_LINK"),
  };
}

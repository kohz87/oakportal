import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { ConnectorUsageDto } from "./connector-dto";
import { usageListSchema } from "./schemas";
import { toUsageDto } from "./to-usage-dto";

// One page (50 rows unless limit says otherwise; page from 1) of the usage rows (connection tests and AI calls), newest first, optionally for one
// connector. countConnectorUsage gives the total for the pager. Rows made in the same moment keep one order, by id.
export async function listConnectorUsage(ctx: Ctx, input?: unknown): Promise<ConnectorUsageDto[]> {
  await requirePermission(ctx, "connectors", "read");
  const req = parseOrThrow(usageListSchema, input ?? {});
  const db = getScopedDb(ctx);
  const logs = await db.connectorUsageLog.findMany({
    where: req.connectorId ? { connectorId: req.connectorId } : {},
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    skip: (req.page - 1) * req.limit,
    take: req.limit,
  });
  const ids = [...new Set(logs.map((log) => log.connectorId))];
  const connectors = ids.length
    ? await db.connector.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, type: true } })
    : [];
  return logs.map((log) => toUsageDto(log, connectors.find((connector) => connector.id === log.connectorId)));
}

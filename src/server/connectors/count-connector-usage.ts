import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { usageListSchema } from "./schemas";

// How many usage rows there are (every page together), optionally for one connector, for the usage log's pager.
export async function countConnectorUsage(ctx: Ctx, input?: unknown): Promise<number> {
  await requirePermission(ctx, "connectors", "read");
  const req = parseOrThrow(usageListSchema, input ?? {});
  return getScopedDb(ctx).connectorUsageLog.count({ where: req.connectorId ? { connectorId: req.connectorId } : {} });
}

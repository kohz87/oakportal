import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";

// Loads one connector of the ctx workspace. Another workspace's id is reported as not found.
export async function loadConnectorRow(ctx: Ctx, connectorId: string) {
  const row = await getScopedDb(ctx).connector.findFirst({ where: { id: connectorId } });
  if (!row) throw new NotFoundError("Connector not found.");
  return row;
}

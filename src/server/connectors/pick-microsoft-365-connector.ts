import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The workspace's Microsoft 365 connector (stored type SHAREPOINT) that every Microsoft 365 feature uses: the enabled default one, else the only
// enabled one. Two enabled connectors with none default give none, so no feature has to guess. Null when there is no enabled connector.
export async function pickMicrosoft365Connector(ctx: Ctx) {
  const rows = await getScopedDb(ctx).connector.findMany({ where: { type: "SHAREPOINT", status: "ENABLED" }, orderBy: { createdAt: "asc" } });
  return rows.find((candidate) => candidate.isDefault) ?? (rows.length === 1 ? rows[0] : null);
}

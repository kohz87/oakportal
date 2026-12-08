import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { readConnectorConfig } from "@/server/connectors/read-connector-config";
import { microsoft365ValuesSchema } from "@/server/connectors/microsoft-365-values-schema";
import type { GraphMailSetup } from "./transport-types";

// The workspace's Microsoft 365 connector (stored type SHAREPOINT) as a mail setup: the enabled default one, else the only enabled one (two
// enabled and none default gives none). Null too unless it has "Send email" on and names a shared mailbox, or when its settings cannot be
// read, so mail falls back to what it did before. The connection test uses this same function, so a passing test means real mail uses Graph.
export async function loadGraphMailSetup(ctx: Ctx): Promise<GraphMailSetup | null> {
  const rows = await getScopedDb(ctx).connector.findMany({ where: { type: "SHAREPOINT", status: "ENABLED" }, orderBy: { createdAt: "asc" } });
  const row = rows.find((candidate) => candidate.isDefault) ?? (rows.length === 1 ? rows[0] : undefined);
  if (!row) return null;
  const parsed = microsoft365ValuesSchema.safeParse(readConnectorConfig(row.id, row.configEncrypted));
  if (!parsed.success || !parsed.data.sendMail || parsed.data.mailbox === "") return null;
  const { tenantId, clientId, clientSecret, mailbox } = parsed.data;
  return { connectorId: row.id, credentials: { tenantId, clientId, clientSecret }, mailbox };
}

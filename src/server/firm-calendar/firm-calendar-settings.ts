import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { readConnectorConfig } from "@/server/connectors/read-connector-config";
import { microsoft365ValuesSchema, type Microsoft365Values } from "@/server/connectors/microsoft-365-values-schema";
import { pickMicrosoft365Connector } from "@/server/connectors/pick-microsoft-365-connector";

export interface FirmCalendarSettings {
  connectorId: string;
  values: Microsoft365Values;
}

// The Microsoft 365 connector that feeds the firm calendar: the workspace's one Microsoft 365 connector (the enabled default, else the only enabled
// one), when it has "calendarEnabled" on and a shared mailbox. With a connectorId, that connector instead (null when it is not enabled or does not
// qualify), so the caller can tell it from the one the job keeps. Reads the settings (secret included) in memory only; nothing here is logged or
// returned to a screen.
export async function firmCalendarSettings(ctx: Ctx, connectorId?: string): Promise<FirmCalendarSettings | null> {
  const row = connectorId
    ? await getScopedDb(ctx).connector.findFirst({ where: { id: connectorId, type: "SHAREPOINT", status: "ENABLED" } })
    : await pickMicrosoft365Connector(ctx);
  if (!row) return null;
  const parsed = microsoft365ValuesSchema.safeParse(readConnectorConfig(row.id, row.configEncrypted));
  if (!parsed.success || !parsed.data.calendarEnabled || parsed.data.mailbox === "" || parsed.data.clientSecret === "") return null;
  return { connectorId: row.id, values: parsed.data };
}

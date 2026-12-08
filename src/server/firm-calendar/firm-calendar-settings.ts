import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { readConnectorConfig } from "@/server/connectors/read-connector-config";
import { microsoft365ValuesSchema, type Microsoft365Values } from "@/server/connectors/microsoft-365-values-schema";

export interface FirmCalendarSettings {
  connectorId: string;
  values: Microsoft365Values;
}

// The Microsoft 365 connector that feeds the firm calendar: enabled, with "calendarEnabled" on and a shared mailbox. The default connector comes
// first. Without a connectorId the first one that qualifies is used; with one, only that connector (null when it does not qualify).
// Reads the settings (secret included) in memory only; nothing here is logged or returned to a screen.
export async function firmCalendarSettings(ctx: Ctx, connectorId?: string): Promise<FirmCalendarSettings | null> {
  const rows = await getScopedDb(ctx).connector.findMany({
    where: { type: "SHAREPOINT", status: "ENABLED", ...(connectorId ? { id: connectorId } : {}) },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  });
  for (const row of rows) {
    const parsed = microsoft365ValuesSchema.safeParse(readConnectorConfig(row.id, row.configEncrypted));
    if (parsed.success && parsed.data.calendarEnabled && parsed.data.mailbox !== "" && parsed.data.clientSecret !== "") {
      return { connectorId: row.id, values: parsed.data };
    }
  }
  return null;
}

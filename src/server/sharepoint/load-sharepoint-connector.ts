import type { Ctx } from "@/lib/ctx/types";
import { readConnectorConfig } from "@/server/connectors/read-connector-config";
import { pickMicrosoft365Connector } from "@/server/connectors/pick-microsoft-365-connector";
import { microsoft365ValuesSchema, type Microsoft365Values } from "@/server/connectors/microsoft-365-values-schema";

export interface SharePointConnector {
  id: string;
  values: Microsoft365Values;
}

// The workspace's Microsoft 365 connector (the enabled default one, else the only enabled one), when SharePoint is switched on in it ("File signed copies to SharePoint", off until an admin
// turns it on) and it has a site. Null when there is none, or its settings cannot be read: SharePoint is then simply off, and nothing that calls this
// (such as e-signing) fails because of it.
export async function loadSharePointConnector(ctx: Ctx): Promise<SharePointConnector | null> {
  const row = await pickMicrosoft365Connector(ctx);
  if (!row) return null;
  const parsed = microsoft365ValuesSchema.safeParse(readConnectorConfig(row.id, row.configEncrypted));
  if (!parsed.success || !parsed.data.sharePointEnabled || parsed.data.siteId === "" || parsed.data.clientSecret === "") return null;
  return { id: row.id, values: parsed.data };
}

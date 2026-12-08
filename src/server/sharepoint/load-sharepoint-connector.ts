import type { Ctx } from "@/lib/ctx/types";
import { readConnectorConfig } from "@/server/connectors/read-connector-config";
import { loadDefaultConnector } from "@/server/connectors/load-default-connector";
import { microsoft365ValuesSchema, type Microsoft365Values } from "@/server/connectors/microsoft-365-values-schema";

export interface SharePointConnector {
  id: string;
  values: Microsoft365Values;
}

// The workspace's enabled default Microsoft 365 connector, when SharePoint is switched on in it ("File signed copies to SharePoint", off until an admin
// turns it on) and it has a site. Null when there is none, or its settings cannot be read: SharePoint is then simply off, and nothing that calls this
// (such as e-signing) fails because of it.
export async function loadSharePointConnector(ctx: Ctx): Promise<SharePointConnector | null> {
  const row = await loadDefaultConnector(ctx, "SHAREPOINT");
  if (!row) return null;
  const parsed = microsoft365ValuesSchema.safeParse(readConnectorConfig(row.id, row.configEncrypted));
  if (!parsed.success || !parsed.data.sharePointEnabled || parsed.data.siteId === "" || parsed.data.clientSecret === "") return null;
  return { id: row.id, values: parsed.data };
}

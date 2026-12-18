import type { Ctx } from "@/lib/ctx/types";
import { DEFAULT_CLIENTS_FOLDER } from "@/lib/graph/graph-constants";
import { pickMicrosoft365Connector } from "@/server/connectors/pick-microsoft-365-connector";
import { readConnectorConfig } from "@/server/connectors/read-connector-config";
import { microsoft365ValuesSchema } from "@/server/connectors/microsoft-365-values-schema";

// The clients folder setting, for wording on pages (also while SharePoint is switched off). "Clients" when there is no readable connector.
export async function loadClientsFolderName(ctx: Ctx): Promise<string> {
  const row = await pickMicrosoft365Connector(ctx);
  if (!row) return DEFAULT_CLIENTS_FOLDER;
  const parsed = microsoft365ValuesSchema.safeParse(readConnectorConfig(row.id, row.configEncrypted));
  return parsed.success ? parsed.data.clientsFolder : DEFAULT_CLIENTS_FOLDER;
}

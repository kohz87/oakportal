import type { Ctx } from "@/lib/ctx/types";
import { AppError } from "@/lib/errors";
import type { SharePointSettings } from "@/lib/sharepoint/sharepoint-settings";
import { loadDefaultConnector } from "./load-default-connector";
import { readConnectorConfig } from "./read-connector-config";
import { CONNECTOR_VALUE_SCHEMAS } from "./provider-schemas";

// The SharePoint settings of the default enabled connector, validated. Throws when it is not set up.
export async function loadSharePointSettings(ctx: Ctx): Promise<SharePointSettings> {
  const connector = await loadDefaultConnector(ctx, "SHAREPOINT");
  if (!connector) {
    throw new AppError("SharePoint is not set up yet. Add it in Setup › Connectors.", "SHAREPOINT_NOT_SET_UP", 422);
  }
  const parsed = CONNECTOR_VALUE_SCHEMAS.SHAREPOINT.safeParse(readConnectorConfig(connector.id, connector.configEncrypted));
  if (!parsed.success) {
    throw new AppError("SharePoint settings are incomplete. Check them in Setup › Connectors.", "SHAREPOINT_INVALID", 422);
  }
  return parsed.data;
}

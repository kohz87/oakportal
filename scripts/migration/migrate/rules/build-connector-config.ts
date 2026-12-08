import { CONNECTOR_VALUE_SCHEMAS } from "@/server/connectors/provider-schemas";
import type { ConnectorTarget } from "./connector-target";
import { textOrEmpty as text } from "./text-or-empty";

// Turns Oakcloud's credentials and settings into the settings Oakportal stores for that connector type, and checks them
// with Oakportal's own schema. Returns null when they do not fit (for example an AI connector with no default model).
export function buildConnectorConfig(
  target: ConnectorTarget,
  credentials: Record<string, unknown>,
  settings: unknown,
  modelIds: string[],
): Record<string, unknown> | null {
  const extra = settings !== null && typeof settings === "object" && !Array.isArray(settings) ? (settings as Record<string, unknown>) : {};
  if (target.type === "AI") {
    const parsed = CONNECTOR_VALUE_SCHEMAS.AI.safeParse({
      provider: target.provider,
      apiKey: text(credentials.apiKey),
      defaultModel: text(extra.defaultModel) || modelIds[0] || "",
      purposeModels: {},
    });
    return parsed.success && parsed.data.apiKey !== "" ? (parsed.data as Record<string, unknown>) : null;
  }
  const parsed = CONNECTOR_VALUE_SCHEMAS.SHAREPOINT.safeParse({
    tenantId: text(credentials.tenantId),
    clientId: text(credentials.clientId),
    clientSecret: text(credentials.clientSecret),
    siteId: text(credentials.siteId),
    driveId: text(credentials.driveId),
  });
  // An Oakcloud connector is a SharePoint one: without a site it has nothing to bring over.
  return parsed.success && parsed.data.clientSecret !== "" && parsed.data.siteId !== "" ? (parsed.data as Record<string, unknown>) : null;
}

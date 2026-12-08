import { chooseMicrosoft365Connector } from "@/server/connectors/choose-microsoft-365-connector";
import { isTenantGuid } from "@/server/connectors/is-tenant-guid";
import { microsoft365ValuesSchema } from "@/server/connectors/microsoft-365-values-schema";
import { readConnectorConfig } from "@/server/connectors/read-connector-config";
import { logger } from "@/lib/log/logger";

export type SignInEntry = { id: string; workspaceId: string; tenantId: string; clientId: string; clientSecret: string };
type ConnectorRow = { id: string; workspaceId: string; isDefault: boolean; configEncrypted: string };

// The one sign-in entry of a workspace, from its enabled Microsoft 365 connectors (oldest first), or null when sign-in is not on for it. This is the
// single rule behind both the sign-in itself and the check on saving: the connector every Microsoft 365 feature uses, its own sign-in switch on, a client
// secret present, and a tenant ID that is a GUID (an older value that is not one is treated as off, and the log says why). Nothing secret is logged.
export function effectiveSignInEntry(enabledOldestFirst: ConnectorRow[]): SignInEntry | null {
  const row = chooseMicrosoft365Connector(enabledOldestFirst);
  if (!row) return null;
  const parsed = microsoft365ValuesSchema.safeParse(readConnectorConfig(row.id, row.configEncrypted));
  if (!parsed.success || !parsed.data.signInEnabled || !parsed.data.clientSecret) return null;
  const { tenantId, clientId, clientSecret } = parsed.data;
  if (!isTenantGuid(tenantId)) {
    logger.warn("Microsoft sign-in: a connector has sign-in on but its tenant ID is not a GUID, so it is treated as off", { workspaceId: row.workspaceId });
    return null;
  }
  return { id: row.id, workspaceId: row.workspaceId, tenantId: tenantId.toLowerCase(), clientId: clientId.toLowerCase(), clientSecret };
}

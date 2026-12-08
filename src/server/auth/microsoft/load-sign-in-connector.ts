import { db } from "@/lib/db/client";
import { readConnectorConfig } from "@/server/connectors/read-connector-config";
import { logger } from "@/lib/log/logger";
import { isTenantGuid } from "@/server/connectors/is-tenant-guid";
import { microsoft365ValuesSchema } from "@/server/connectors/microsoft-365-values-schema";
import type { SignInConnectorResult } from "./sign-in-connector";

// The Microsoft 365 connector(s) with "Let staff sign in" on, across workspaces (a person is not signed in yet, so there is no workspace to ask).
// Only an enabled connector of an active workspace counts. Several workspaces may each have one only if they share the tenant and the
// client ID; otherwise "mismatch" (sign-in is refused). When the secrets differ, the most recently saved one is used.
// "off" means no connector has sign-in on (nothing to audit into). A mismatch carries the workspaces, so it is audited where the admins can see it.
export async function loadSignInConnector(): Promise<SignInConnectorResult> {
  const rows = await db.connector.findMany({
    where: { type: "SHAREPOINT", status: "ENABLED", workspace: { status: "ACTIVE" } },
    orderBy: { updatedAt: "desc" },
    select: { id: true, workspaceId: true, configEncrypted: true },
  });
  const on: { workspaceId: string; tenantId: string; clientId: string; clientSecret: string }[] = [];
  for (const row of rows) {
    const parsed = microsoft365ValuesSchema.safeParse(readConnectorConfig(row.id, row.configEncrypted));
    if (!parsed.success || !parsed.data.signInEnabled || !parsed.data.clientSecret) continue;
    const { tenantId, clientId, clientSecret } = parsed.data;
    // Saved before the GUID was checked: sign-in is off for it (mail and calendar still work), and the log says why.
    if (!isTenantGuid(tenantId)) {
      logger.warn("Microsoft sign-in: a connector has sign-in on but its tenant ID is not a GUID, so it is treated as off", { workspaceId: row.workspaceId });
      continue;
    }
    on.push({ workspaceId: row.workspaceId, tenantId: tenantId.toLowerCase(), clientId: clientId.toLowerCase(), clientSecret });
  }
  const first = on[0];
  if (!first) return { ok: false, reason: "off", workspaceIds: [] };
  const workspaceIds = [...new Set(on.map((c) => c.workspaceId))];
  if (on.some((c) => c.tenantId !== first.tenantId || c.clientId !== first.clientId)) return { ok: false, reason: "mismatch", workspaceIds };
  return { ok: true, connector: { tenantId: first.tenantId, clientId: first.clientId, clientSecret: first.clientSecret, workspaceIds } };
}

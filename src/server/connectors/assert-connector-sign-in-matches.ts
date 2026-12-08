import { assertSignInMatchesOtherWorkspaces } from "@/server/auth/microsoft/assert-sign-in-matches-other-workspaces";
import { isTenantGuid } from "./is-tenant-guid";
import { microsoft365ValuesSchema } from "./microsoft-365-values-schema";
import { readConnectorConfig } from "./read-connector-config";

// For a connector about to be switched on or made the default: when it is a Microsoft 365 one that would let staff sign in, it must use the same tenant
// and client ID as any other workspace that has sign-in on (the check upsertConnector makes when saving). Anything else passes untouched.
export async function assertConnectorSignInMatches(row: { id: string; type: string; workspaceId: string; configEncrypted: string }): Promise<void> {
  if (row.type !== "SHAREPOINT") return;
  const parsed = microsoft365ValuesSchema.safeParse(readConnectorConfig(row.id, row.configEncrypted));
  if (!parsed.success || !parsed.data.signInEnabled || !parsed.data.clientSecret || !isTenantGuid(parsed.data.tenantId)) return;
  await assertSignInMatchesOtherWorkspaces(row.workspaceId, parsed.data.tenantId, parsed.data.clientId);
}

import { db } from "@/lib/db/client";
import { effectiveSignInEntry, type SignInEntry } from "./effective-sign-in-entry";
import type { SignInConnectorResult } from "./sign-in-connector";

// The Microsoft 365 connector(s) with "Let staff sign in" on, across workspaces (a person is not signed in yet, so there is no workspace to ask).
// Per workspace the connector is the one every Microsoft 365 feature uses (the enabled default, else the only enabled one, see
// chooseMicrosoft365Connector); it counts only when its own sign-in switch is on. Another enabled connector of that workspace never switches sign-in on.
// Several workspaces may each have one only if they share the tenant and the client ID; otherwise "mismatch" (sign-in is refused).
// When the secrets differ, the one of the connector with the lowest id is used, so saving or testing a connector cannot move it.
// "off" means no connector has sign-in on (nothing to audit into). A mismatch carries the workspaces, so it is audited where the admins can see it.
export async function loadSignInConnector(): Promise<SignInConnectorResult> {
  const rows = await db.connector.findMany({
    where: { type: "SHAREPOINT", status: "ENABLED", workspace: { status: "ACTIVE" } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { id: true, workspaceId: true, isDefault: true, configEncrypted: true },
  });
  const byWorkspace = new Map<string, typeof rows>();
  for (const row of rows) byWorkspace.set(row.workspaceId, [...(byWorkspace.get(row.workspaceId) ?? []), row]);
  const on: SignInEntry[] = [];
  for (const group of byWorkspace.values()) {
    const entry = effectiveSignInEntry(group);
    if (entry) on.push(entry);
  }
  on.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const first = on[0];
  if (!first) return { ok: false, reason: "off", workspaceIds: [] };
  const workspaceIds = [...new Set(on.map((c) => c.workspaceId))];
  if (on.some((c) => c.tenantId !== first.tenantId || c.clientId !== first.clientId)) return { ok: false, reason: "mismatch", workspaceIds };
  return { ok: true, connector: { tenantId: first.tenantId, clientId: first.clientId, clientSecret: first.clientSecret, workspaceIds } };
}

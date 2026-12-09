import { db } from "@/lib/db/client";
import { ValidationError } from "@/lib/errors";
import { effectiveSignInEntry } from "./effective-sign-in-entry";

// Sign-in is refused for everyone (and Microsoft sessions stop working) when two workspaces switch it on with another tenant or client ID. So a change that gives this workspace a
// sign-in entry is refused here when another active workspace already has it on (through its Microsoft 365 connector) with different ones.
// Reads other workspaces' connectors on purpose: sign-in is one setting for the whole install. Only ids are compared; nothing is returned or logged.
export async function assertSignInMatchesOtherWorkspaces(workspaceId: string, tenantId: string, clientId: string): Promise<void> {
  const rows = await db.connector.findMany({
    where: { type: "SHAREPOINT", status: "ENABLED", workspaceId: { not: workspaceId }, workspace: { status: "ACTIVE" } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { id: true, workspaceId: true, isDefault: true, configEncrypted: true },
  });
  const byWorkspace = new Map<string, typeof rows>();
  for (const row of rows) byWorkspace.set(row.workspaceId, [...(byWorkspace.get(row.workspaceId) ?? []), row]);
  for (const group of byWorkspace.values()) {
    const entry = effectiveSignInEntry(group);
    if (!entry || (entry.tenantId === tenantId.toLowerCase() && entry.clientId === clientId.toLowerCase())) continue;
    throw new ValidationError("Some fields are invalid", {
      signInEnabled: ["After this change, this workspace's Microsoft 365 connector would let staff sign in with a different tenant ID or client ID than another workspace. Every workspace must use the same ones."],
    });
  }
}

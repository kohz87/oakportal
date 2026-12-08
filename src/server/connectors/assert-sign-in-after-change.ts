import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { assertSignInMatchesOtherWorkspaces } from "@/server/auth/microsoft/assert-sign-in-matches-other-workspaces";
import { effectiveSignInEntry } from "@/server/auth/microsoft/effective-sign-in-entry";
import { applySignInChange, type SignInChange, type SignInRow } from "./apply-sign-in-change";

// Run before saving, switching on, switching off or making default a connector: works out the sign-in entry this workspace would have AFTER the change
// (the same rule sign-in uses, effectiveSignInEntry over the enabled connectors) and refuses it when another workspace's sign-in uses a different tenant ID or
// client ID. A change that leaves the entry as it was, or leaves sign-in off for this workspace, always passes. Nothing is written, nothing secret is returned.
export async function assertSignInAfterChange(ctx: Ctx, change: SignInChange): Promise<void> {
  const rows: SignInRow[] = await getScopedDb(ctx).connector.findMany({
    where: { type: "SHAREPOINT" },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { id: true, workspaceId: true, isDefault: true, status: true, configEncrypted: true },
  });
  const entryOf = (list: SignInRow[]) => effectiveSignInEntry(list.filter((row) => row.status === "ENABLED"));
  const before = entryOf(rows);
  const after = entryOf(applySignInChange(rows, change, ctx.workspaceId));
  if (!after) return;
  if (before && before.tenantId === after.tenantId && before.clientId === after.clientId) return;
  await assertSignInMatchesOtherWorkspaces(ctx.workspaceId, after.tenantId, after.clientId);
}

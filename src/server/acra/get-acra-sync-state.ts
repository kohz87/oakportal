import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// The single sync state row of this workspace (id "main"), or null before the first sync.
export async function getAcraSyncState(ctx: Ctx) {
  await requirePermission(ctx, "acra", "read");
  return getScopedDb(ctx).acraSyncState.findFirst({ where: { id: "main" } });
}

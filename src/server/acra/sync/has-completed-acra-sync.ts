import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// True once this workspace has finished at least one sync. The daily job syncs only such workspaces: the first sync is a person pressing Sync now.
export async function hasCompletedAcraSync(ctx: Ctx): Promise<boolean> {
  const state = await getScopedDb(ctx).acraSyncState.findFirst({ where: { id: "main", lastCompletedAt: { not: null } }, select: { id: true } });
  return state !== null;
}

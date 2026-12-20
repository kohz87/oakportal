import { writeAudit } from "@/lib/audit/write-audit";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { runAfterResponse } from "@/lib/http/run-after-response";
import { logger } from "@/lib/log/logger";
import { requirePermission } from "@/lib/permissions/require-permission";
import { ACRA_SYNC_GRANTS } from "./acra-sync-config";
import { isAcraLockHeld } from "./is-acra-lock-held";
import { syncAcraWorkspace } from "./sync-acra-workspace";

export interface StartAcraSyncResult {
  ok: boolean;
  message?: string;
  error?: string;
}

// "Sync now": checks acra:update, records who asked in the audit log, and starts a forced sync of the workspace in the background, then
// returns at once (afterAccepting: the sync follows an accepted smaller register, and the audit entry says so, not "Sync now"). A sync whose heartbeat is fresh is refused here; the lock inside the sync stops a second one from starting if two clicks race.
export async function startAcraSync(ctx: Ctx, options: { afterAccepting?: boolean } = {}): Promise<StartAcraSyncResult> {
  await requirePermission(ctx, "acra", "update");
  const scoped = getScopedDb(ctx);
  const state = await scoped.acraSyncState.findFirst({ where: { id: "main" }, select: { lockHeartbeatAt: true } });
  if (isAcraLockHeld(state?.lockHeartbeatAt)) return { ok: false, error: "An ACRA sync is already running." };
  await scoped.$transaction((tx) =>
    writeAudit(tx, ctx, { action: "ACRA_SYNC_STARTED", resource: "acra", summary: options.afterAccepting ? "Started an ACRA sync (after accepting a smaller register)" : "Started an ACRA sync (Sync now)" }),
  );
  const systemCtx = makeSystemCtx(ctx.workspaceId, "ACRA sync", ACRA_SYNC_GRANTS);
  await runAfterResponse(async () => {
    try {
      const result = await syncAcraWorkspace(systemCtx, { force: true });
      logger.info("Manual ACRA sync finished", { workspaceId: ctx.workspaceId, synced: result.synced, error: result.error });
    } catch (err) {
      logger.error("Manual ACRA sync crashed", { workspaceId: ctx.workspaceId, reason: err instanceof Error ? err.message : "unknown" });
    }
  });
  return { ok: true, message: "ACRA sync started. The records are re-downloaded and imported in the background." };
}

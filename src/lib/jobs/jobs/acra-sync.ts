import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { logger } from "@/lib/log/logger";
import { listActiveWorkspaceIds } from "@/lib/workspace/list-active-workspace-ids";
import { ACRA_SYNC_GRANTS } from "@/server/acra/sync/acra-sync-config";
import { hasCompletedAcraSync } from "@/server/acra/sync/has-completed-acra-sync";
import { syncAcraWorkspace } from "@/server/acra/sync/sync-acra-workspace";
import type { JobContext } from "../types";

// Daily: re-imports the ACRA mirror of every active workspace that has synced before, when the data.gov.sg collection has changed. The
// first sync of a workspace is never the job's: a person presses Sync now and checks the result, since a sync moves company dates.
// Each workspace runs under a system ctx with only the ACRA grants. One workspace failing is logged and does not stop the others;
// when every workspace tried failed, the job fails so the run shows in the job list.
export async function acraSyncJob(jobCtx?: JobContext): Promise<string> {
  const workspaceIds = await listActiveWorkspaceIds();
  let synced = 0;
  let skipped = 0;
  let failed = 0;
  let waiting = 0;
  for (const workspaceId of workspaceIds) {
    try {
      const ctx = makeSystemCtx(workspaceId, "ACRA sync", ACRA_SYNC_GRANTS);
      if (!(await hasCompletedAcraSync(ctx))) {
        waiting++;
        continue;
      }
      const result = await syncAcraWorkspace(ctx);
      if (result.error) failed++;
      else if (result.synced) synced++;
      else skipped++;
    } catch (err) {
      failed++;
      jobCtx?.log.error("ACRA sync failed for a workspace", { workspaceId });
      logger.error("ACRA sync job error", { reason: err instanceof Error ? err.message : "unknown" });
    }
  }
  jobCtx?.log.info("ACRA sync checked", { workspaces: workspaceIds.length, synced, skipped, failed, waiting });
  const detail =
    "ACRA sync: " + synced + " synced, " + skipped + " skipped, " + failed + " failed, " + waiting + " waiting for a first Sync now, of " + workspaceIds.length + " workspaces";
  if (failed > 0 && failed === workspaceIds.length - waiting) throw new Error(detail);
  return detail;
}

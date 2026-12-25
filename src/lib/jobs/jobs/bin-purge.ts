import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { listActiveWorkspaceIds } from "@/lib/workspace/list-active-workspace-ids";
import { purgeDeletedBefore } from "@/server/recycle-bin/purge-deleted-before";
import type { JobContext } from "../types";
import { workspaceJobResult } from "../workspace-job-result";
import { DAY_MS } from "@/lib/time/ms-constants";

export const BIN_RETENTION_DAYS = 30;

// Hard-deletes bin records deleted more than 30 days ago, one workspace at a time. Idempotent: a purged record is gone,
// so a second run finds nothing new. Registered daily at 04:27 in register-core-jobs.ts.
export async function binPurgeJob(jobCtx: JobContext): Promise<string> {
  const cutoff = new Date(Date.now() - BIN_RETENTION_DAYS * DAY_MS);
  const workspaceIds = await listActiveWorkspaceIds();
  let purged = 0;
  let skipped = 0;
  let failed = 0;
  for (const workspaceId of workspaceIds) {
    const ctx = makeSystemCtx(workspaceId, "Recycle bin purge", ["bin:delete"]);
    try {
      const result = await purgeDeletedBefore(ctx, cutoff);
      purged += result.purged;
      skipped += result.skipped;
    } catch (err) {
      failed++;
      jobCtx.log.warn("bin purge failed for workspace", {
        workspaceId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
  jobCtx.log.info("bin purge done", { purged, skipped, workspaces: workspaceIds.length });
  return workspaceJobResult("Purged " + purged + " records, " + skipped + " left in place, across " + workspaceIds.length + " workspaces", workspaceIds.length - failed, failed);
}

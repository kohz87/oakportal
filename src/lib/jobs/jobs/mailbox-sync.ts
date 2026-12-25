import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { logger } from "@/lib/log/logger";
import { listActiveWorkspaceIds } from "@/lib/workspace/list-active-workspace-ids";
import { MAILBOX_SYSTEM_GRANTS } from "@/server/mailbox-sync/mailbox-sync-constants";
import { syncMailbox } from "@/server/mailbox-sync/sync-mailbox";
import type { JobContext } from "../types";
import { workspaceJobResult } from "../workspace-job-result";

// Reads the shared mailbox of every active workspace that has Read email on in its Microsoft 365 connector. One workspace failing is logged (never its text) and does not stop the others; one run at a time per workspace is
// kept by the lock inside syncMailbox. Registered every 15 minutes in register-core-jobs.ts.
export async function mailboxSyncJob(jobCtx?: JobContext): Promise<string> {
  // The sync itself finds the workspace's enabled Microsoft 365 connector and does nothing when Read email is off.
  const ids = await listActiveWorkspaceIds();
  let synced = 0;
  let linked = 0;
  let failed = 0;
  for (const workspaceId of ids) {
    try {
      const result = await syncMailbox(makeSystemCtx(workspaceId, "Mailbox sync", MAILBOX_SYSTEM_GRANTS));
      if (result.status === "done") {
        synced++;
        linked += result.linked;
      }
    } catch (err) {
      failed++;
      jobCtx?.log.error("mailbox sync failed for a workspace", { workspaceId });
      logger.error("Mailbox sync job error", { reason: err instanceof Error ? err.name : "unknown" });
    }
  }
  jobCtx?.log.info("mailbox sync finished", { workspaces: ids.length, synced, linked });
  return workspaceJobResult("Read " + synced + " of " + ids.length + " mailboxes, " + linked + " emails added", synced, failed);
}

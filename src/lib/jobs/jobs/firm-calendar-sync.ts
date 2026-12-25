import { errorMessage } from "@/lib/log/error-message";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { listActiveWorkspaceIds } from "@/lib/workspace/list-active-workspace-ids";
import { FIRM_CALENDAR_GRANTS } from "@/server/firm-calendar/calendar-constants";
import { syncFirmCalendar } from "@/server/firm-calendar/sync-firm-calendar";
import { jobResult } from "../job-result";
import type { JobContext } from "../types";

// Keeps the firm calendar of every workspace that has the Microsoft 365 calendar switched on up to date. A workspace without it is skipped, one
// that fails is logged (without any token or title) and the others carry on. Idempotent: a run that finds everything in place changes nothing, and
// the workspace lock inside the service keeps it from running beside the "Sync calendar now" button.
export async function firmCalendarSyncJob(jobCtx: JobContext): Promise<string> {
  const workspaceIds = await listActiveWorkspaceIds();
  let synced = 0;
  let changes = 0;
  let failed = 0;
  // Workspaces whose calendar is right now, or at least got some of its changes.
  let good = 0;
  for (const workspaceId of workspaceIds) {
    try {
      const result = await syncFirmCalendar(makeSystemCtx(workspaceId, "Firm calendar sync", FIRM_CALENDAR_GRANTS));
      if (result.ran) synced++;
      changes += result.created + result.updated + result.deleted;
      failed += result.failed;
      if (result.ran && (result.failed === 0 || result.created + result.updated + result.deleted > 0)) good++;
    } catch (err) {
      failed++;
      // A GraphError message is fixed text and never holds a token or a body.
      jobCtx.log.warn("firm calendar sync failed", { workspaceId, error: errorMessage(err) });
    }
  }
  jobCtx.log.info("firm calendar sync done", { workspaces: workspaceIds.length, synced, changes, failed });
  return jobResult("Firm calendar: " + synced + " workspaces synced, " + changes + " events changed, " + failed + " failed", good, failed);
}

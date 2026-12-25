import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { listActiveWorkspaceIds } from "@/lib/workspace/list-active-workspace-ids";
import { listDueReminderRequests } from "@/server/requests/due-reminder-requests";
import { sendRequestReminder } from "@/server/requests/send-request-reminder";
import { jobResult } from "../job-result";
import type { JobContext } from "../types";

const REMINDER_GRANTS = ["vault:read", "vault:update"]; // requests use the vault resource

// Sends the reminders due on open document requests, one workspace at a time. Idempotent: a sent reminder moves
// nextReminderAt forward, so a second run sends nothing new. A failure on one request does not stop the others.
export async function documentRequestRemindersJob(jobCtx: JobContext): Promise<string> {
  const now = new Date();
  const workspaceIds = await listActiveWorkspaceIds();
  let sent = 0;
  let failed = 0;
  for (const workspaceId of workspaceIds) {
    const ctx = makeSystemCtx(workspaceId, "Document request reminders", REMINDER_GRANTS);
    try {
      const due = await listDueReminderRequests(ctx, now);
      for (const request of due) {
        try {
          const result = await sendRequestReminder(ctx, request.id, now);
          sent += result.sent;
        } catch (err) {
          failed++;
          jobCtx.log.warn("document request reminder failed", {
            workspaceId,
            requestId: request.id,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }
    } catch (err) {
      failed++;
      jobCtx.log.warn("document request reminders failed for workspace", {
        workspaceId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
  jobCtx.log.info("document request reminders done", { sent, failed, workspaces: workspaceIds.length });
  return jobResult("Sent " + sent + " reminder emails, " + failed + " failed, across " + workspaceIds.length + " workspaces", sent, failed);
}

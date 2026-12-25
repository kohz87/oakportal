import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { getScopedDb } from "@/lib/db/scoped";
import { listActiveWorkspaceIds } from "@/lib/workspace/list-active-workspace-ids";
import { sendDueSigningReminders } from "@/server/esigning/public/send-due-signing-reminders";
import { jobResult } from "../job-result";
import type { JobContext } from "../types";

// Sends signing reminders that are due on open envelopes. Idempotent: each reminder is recorded as an event.
// Registered in register-core-jobs.ts as "0 10 * * *" (Singapore time).
export async function esigningRemindersJob(jobCtx: JobContext): Promise<string> {
  const now = new Date();
  const workspaceIds = await listActiveWorkspaceIds();
  let sent = 0;
  let failed = 0;
  for (const workspaceId of workspaceIds) {
    const ctx = makeSystemCtx(workspaceId, "E-signing reminders", []);
    try {
      const envelopes = await getScopedDb(ctx).esigningEnvelope.findMany({
        where: { status: { in: ["SENT", "IN_PROGRESS"] }, OR: [{ reminderFrequencyDays: { not: null } }, { expiryWarningDays: { not: null } }] },
        select: { id: true },
      });
      for (const envelope of envelopes) {
        try {
          const result = await sendDueSigningReminders(ctx, envelope.id, now);
          sent += result.sent;
          failed += result.failed;
        } catch (err) {
          failed++;
          jobCtx.log.warn("e-signing reminder failed", { workspaceId, envelopeId: envelope.id, error: err instanceof Error ? err.message : String(err) });
        }
      }
    } catch (err) {
      failed++;
      jobCtx.log.warn("e-signing reminders failed for workspace", { workspaceId, error: err instanceof Error ? err.message : String(err) });
    }
  }
  return jobResult("Sent " + sent + " e-signing reminders, " + failed + " failed, across " + workspaceIds.length + " workspaces", sent, failed);
}

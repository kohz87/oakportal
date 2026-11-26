import { listActiveWorkspaceIds } from "@/lib/workspace/list-active-workspace-ids";
import { db } from "@/lib/db/client";
import { sendDueSigningReminders } from "@/server/esigning/public/send-due-signing-reminders";
import type { JobContext } from "../types";

// Sends signing reminders that are due on open envelopes. Idempotent: each reminder is recorded as an event.
// Registered in register-core-jobs.ts as "0 10 * * *" (Singapore time).
export async function esigningRemindersJob(jobCtx: JobContext): Promise<string> {
  const now = new Date();
  const workspaceIds = await listActiveWorkspaceIds();
  let sent = 0;
  let failed = 0;
  for (const workspaceId of workspaceIds) {
    const envelopes = await db.esigningEnvelope.findMany({
      where: { workspaceId, status: { in: ["SENT", "IN_PROGRESS"] }, reminderFrequencyDays: { not: null } },
      select: { id: true },
    });
    for (const envelope of envelopes) {
      try {
        sent += await sendDueSigningReminders(workspaceId, envelope.id, now);
      } catch (err) {
        failed++;
        jobCtx.log.warn("e-signing reminder failed", { workspaceId, envelopeId: envelope.id, error: err instanceof Error ? err.message : String(err) });
      }
    }
  }
  return "Sent " + sent + " e-signing reminders, " + failed + " failed, across " + workspaceIds.length + " workspaces";
}

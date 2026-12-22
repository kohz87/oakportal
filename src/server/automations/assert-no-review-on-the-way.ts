import type { ScopedTx } from "@/lib/db/scoped-types";
import { ConflictError } from "@/lib/errors";

// Refuses another AI review of a response while one is waiting to be matched, waiting to run, running or due to be tried again.
// A review asked for by any automation counts, as they all write the same response. exceptStepId is the step being retried.
export async function assertNoReviewOnTheWay(tx: ScopedTx, submissionId: string, exceptStepId?: string): Promise<void> {
  const where = { trigger: "FORM_SUBMITTED" as const, subjectId: submissionId };
  const waiting = await tx.automationEvent.count({ where: { ...where, status: { in: ["PENDING", "PROCESSING"] } } });
  if (waiting > 0) throw new ConflictError("An AI review for this response is already waiting to run.");
  // Once matched, the event is done but its review may still be on the way.
  const events = await tx.automationEvent.findMany({ where, select: { id: true } });
  const runs = await tx.automationRun.findMany({ where: { eventId: { in: events.map((event) => event.id) } }, select: { id: true } });
  const open = await tx.automationStepRun.count({
    where: {
      runId: { in: runs.map((run) => run.id) },
      actionType: "AI_REVIEW",
      status: { in: ["PENDING", "PROCESSING", "FAILED_RETRYABLE"] },
      ...(exceptStepId ? { id: { not: exceptStepId } } : {}),
    },
  });
  if (open > 0) throw new ConflictError("An AI review for this response is still running or waiting to try again.");
}

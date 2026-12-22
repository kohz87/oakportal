import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { writeAiReviewInTx } from "./write-ai-review-in-tx";

// When an AI review step goes to a person, the response shows that the review failed, and why. It runs inside the transaction
// that closes the step, while that transaction holds the step's row. Nothing is written when the step's own run already stored
// a review, when the response is gone, and a completed review is never replaced (mergeAiReview).
export async function writeGivenUpAiReview(tx: ScopedTx, ctx: Ctx, stepRunId: string, error: string): Promise<void> {
  const step = await tx.automationStepRun.findFirst({ where: { id: stepRunId, actionType: "AI_REVIEW" }, select: { runId: true, effectKey: true } });
  if (!step) return;
  // Separate queries: the scoped client refuses relation selects.
  const run = await tx.automationRun.findFirst({ where: { id: step.runId }, select: { automationId: true, eventId: true } });
  if (!run) return;
  const event = await tx.automationEvent.findFirst({ where: { id: run.eventId }, select: { subjectId: true } });
  const row = event ? await tx.formSubmission.findFirst({ where: { id: event.subjectId, deletedAt: null }, select: { id: true, metadata: true } }) : null;
  if (!row || asJsonRecord(asJsonRecord(row.metadata).aiReview).runKey === step.effectKey) return;
  const automation = await tx.automation.findFirst({ where: { id: run.automationId }, select: { ownerUserId: true } });
  await writeAiReviewInTx(
    tx,
    ctx,
    row.id,
    { runKey: step.effectKey, model: "", processedAt: new Date().toISOString(), unsupportedAttachmentNames: [], outcome: { status: "failed", error } },
    { automationId: run.automationId, runId: step.runId, ownerUserId: automation?.ownerUserId ?? null },
  );
}

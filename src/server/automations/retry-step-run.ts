import { writeAudit } from "@/lib/audit/write-audit";
import { RESTORED_STEP_CODE } from "@/lib/backup/restore/pause-automations-after-restore";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertNotAgent } from "@/lib/permissions/assert-not-agent";
import { requirePermission } from "@/lib/permissions/require-permission";
import { formatDate } from "@/lib/time/format";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { laterOfNow } from "./run/later-of-now";
import { refreshRunStatus } from "./run/refresh-run-status";
import { assertNoReviewOnTheWay } from "./assert-no-review-on-the-way";
import { lockResponseForReview } from "./lock-response-for-review";
import { needsScoreRetryConfirm } from "./needs-score-retry-confirm";
import { RetryNeedsConfirmError } from "./retry-needs-confirm-error";
import { retryStepSchema } from "./schemas";

// Puts a step that needs attention back in the queue: pending, tries reset, due now. The runner then takes it under the usual lease, so it is
// never run by two workers at once. An archived automation's step cannot be retried (the runner would send it back straight away). A late
// Retry of an old or restored Hand to Score step could start a second Score job, so it needs confirmed: true (needsScoreRetryConfirm).
export async function retryStepRun(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  assertNotAgent(ctx, "Steps can only be retried by a person.");
  const { stepRunId, confirmed } = parseOrThrow(retryStepSchema, input);
  await requirePermission(ctx, "automations", "approve");
  const scoped = getScopedDb(ctx);
  const step = await scoped.automationStepRun.findFirst({ where: { id: stepRunId } });
  if (!step) throw new NotFoundError("That step no longer exists.");
  const run = await scoped.automationRun.findFirst({ where: { id: step.runId }, select: { id: true, automationId: true, status: true } });
  if (!run) throw new NotFoundError("That step no longer exists.");
  const automation = await scoped.automation.findFirst({ where: { id: run.automationId }, select: { id: true, name: true, status: true, deletedAt: true } });
  if (!automation) throw new NotFoundError("That step no longer exists.");
  if (automation.deletedAt !== null || automation.status === "ARCHIVED") {
    throw new ConflictError("This automation is archived, so its steps cannot be retried. Make a new one instead.");
  }
  if (run.status === "DISMISSED") throw new ConflictError("This run was dismissed, so its steps cannot be retried.");
  if (step.status !== "NEEDS_ATTENTION") throw new ConflictError("Only a step that needs attention can be retried.");
  // Steps run in order, so this one was never tried before the step ahead of it succeeded. A step's row is made with its run, maybe days earlier.
  // Not so after a restore (the earlier steps may have been finished again since), so a restored step keeps its createdAt.
  const earlier = await scoped.automationStepRun.findFirst({
    where: { runId: run.id, position: { lt: step.position }, status: "SUCCEEDED", finishedAt: { not: null } },
    orderBy: { finishedAt: "desc" },
    select: { finishedAt: true },
  });
  const after = step.lastErrorCode === RESTORED_STEP_CODE ? null : earlier?.finishedAt;
  const notBefore = after && after > step.createdAt ? after : step.createdAt;
  if (!confirmed && needsScoreRetryConfirm(step.actionType, step.lastErrorCode, notBefore, new Date())) {
    throw new RetryNeedsConfirmError("Score may already have this from " + formatDate(notBefore) + ". Check Score's jobs first, or Retry anyway.");
  }
  // Retrying an AI review asks for another review of the response, so it waits its turn with "Re-run AI review".
  const reviewOf = step.actionType === "AI_REVIEW" ? await scoped.automationRun.findFirst({ where: { id: run.id }, select: { eventId: true } }) : null;
  const event = reviewOf ? await scoped.automationEvent.findFirst({ where: { id: reviewOf.eventId }, select: { subjectId: true } }) : null;
  return scoped.$transaction(async (tx) => {
    if (event) {
      await lockResponseForReview(tx, ctx.workspaceId, event.subjectId);
      await assertNoReviewOnTheWay(tx, event.subjectId, stepRunId);
    }
    const at = laterOfNow(new Date());
    const done = await tx.automationStepRun.updateMany({
      where: { id: stepRunId, status: "NEEDS_ATTENTION", lastErrorCode: step.lastErrorCode },
      data: { status: "PENDING", attempts: 0, claimToken: null, leaseExpiresAt: null, startedAt: null, finishedAt: null, availableAt: at, lastErrorCode: null, lastError: null, needsInput: null },
    });
    if (done.count !== 1) throw new ConflictError("This step changed while you were retrying it. Reload and try again.");
    await refreshRunStatus(tx, run.id, at);
    await writeAudit(tx, ctx, {
      action: "AUTOMATION_STEP_RETRIED",
      resource: "automations",
      resourceId: run.id,
      summary: "Retry asked for a step in automation " + automation.name,
      after: { stepRunId, runId: run.id, automationId: automation.id, position: step.position, attemptsBefore: step.attempts, ...(confirmed ? { confirmed: true } : {}) },
    });
    return { id: stepRunId };
  });
}

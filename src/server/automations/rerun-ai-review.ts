import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { assertNotAgent } from "@/lib/permissions/assert-not-agent";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { automationEventKey } from "./events/automation-event-key";
import { emitAutomationEvent } from "./events/emit-automation-event";
import { submissionIdSchema } from "./schemas";
import { findAiReviewAutomation } from "./find-ai-review-automation";
import { assertNoReviewOnTheWay } from "./assert-no-review-on-the-way";
import { lockResponseForReview } from "./lock-response-for-review";

// Asks for a fresh AI review of one response. It writes a new event with a new key, so the runner makes exactly one new run for the form's AI
// review automation, and that run asks the AI again (its effect key is new). Staff edits to a response never do this by themselves (DECISIONS 13).
// Another request is refused while one is waiting, running or due to be tried again. Two requests at the same moment share one event key, so they
// make one event and one audit entry.
export async function rerunAiReview(ctx: Ctx, input: unknown): Promise<{ automationId: string }> {
  assertNotAgent(ctx, "AI reviews can only be asked for by a person.");
  const { submissionId } = parseOrThrow(submissionIdSchema, input);
  await requirePermission(ctx, "automations", "approve");
  await requirePermission(ctx, "forms", "update");
  const scoped = getScopedDb(ctx);
  const submission = await scoped.formSubmission.findFirst({ where: { id: submissionId, deletedAt: null }, select: { id: true, formId: true } });
  if (!submission) throw new NotFoundError("This response no longer exists.");
  const automation = await findAiReviewAutomation(ctx, submission.formId);
  if (!automation) throw new ValidationError("Turn on an AI review automation for this form first.");
  return scoped.$transaction(async (tx) => {
    await lockResponseForReview(tx, ctx.workspaceId, submission.id);
    await assertNoReviewOnTheWay(tx, submission.id);
    const earlier = await tx.automationEvent.count({ where: { trigger: "FORM_SUBMITTED", subjectId: submission.id, eventKey: { startsWith: "rerun:" } } });
    const eventKey = automationEventKey({ rerunOf: submission.id, n: earlier + 1 });
    const written = await emitAutomationEvent(tx, ctx, { trigger: "FORM_SUBMITTED", eventKey, subjectId: submission.id, formId: submission.formId });
    if (written === "none") throw new ConflictError("The AI review automation is not on any more. Turn it on and try again.");
    if (written === "duplicate") return { automationId: automation.id };
    await writeAudit(tx, ctx, {
      action: "AUTOMATION_AI_REVIEW_RERUN",
      resource: "automations",
      resourceId: automation.id,
      summary: "Asked for a new AI review of a response",
      after: { automationId: automation.id, submissionId: submission.id, eventKey },
    });
    return { automationId: automation.id };
  });
}

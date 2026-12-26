import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { ConflictError } from "@/lib/errors";
import { aiReviewRivalMessage } from "./ai-review-rival-message";
import { assertStepTemplatesLive } from "./assert-step-templates-live";
import { findEnabledAiReviewRival } from "./find-enabled-ai-review-rival";
import { lockFormAutomations } from "./lock-form-automations";

// The write that turns an automation on, inside the caller's transaction; the caller has checked the permission and what stops a turn-on. The
// person becomes its owner (a run acts as that person). The start time is the database clock, the same clock an event's occurredAt uses, so an
// event written after this moment is matched. Every turn-on sets a new start time, so events that happened while it was paused are never run
// (DECISIONS 17).
export async function turnOnInTransaction(
  tx: ScopedTx,
  ctx: Ctx,
  automation: { id: string; name: string; status: string; revision: number; formId: string | null },
): Promise<{ id: string }> {
  const automationId = automation.id;
  const ownerId = ctx.userId!;
  // The form is locked before the steps are read, so a save and a turn-on for one form cannot cross.
  if (automation.formId !== null) await lockFormAutomations(tx, ctx.workspaceId, automation.formId);
  const steps = await tx.automationStep.findMany({ where: { automationId }, select: { actionType: true, config: true } });
  if (automation.formId !== null && steps.some((step) => step.actionType === "AI_REVIEW")) {
    const rival = await findEnabledAiReviewRival(tx, automation.formId, automationId);
    if (rival) throw new ConflictError(aiReviewRivalMessage(rival.name));
  }
  const [clock] = await tx.$queryRaw<{ now: Date }[]>`SELECT now() AS now`;
  const enabledAt = clock.now;
  const done = await tx.automation.updateMany({
    // The revision is the one that was checked: a save made meanwhile refuses the turn-on.
    where: { id: automationId, revision: automation.revision, status: { in: ["DRAFT", "PAUSED"] }, deletedAt: null },
    data: { status: "ENABLED", enabledAt, enabledById: ownerId, ownerUserId: ownerId, pausedReason: null },
  });
  if (done.count !== 1) throw new ConflictError("This automation changed while you were turning it on. Reload and try again.");
  await assertStepTemplatesLive(tx, steps);
  await writeAudit(tx, ctx, {
    action: "AUTOMATION_ENABLED",
    resource: "automations",
    resourceId: automationId,
    summary: "Turned on automation " + automation.name,
    before: { status: automation.status },
    after: { status: "ENABLED", ownerUserId: ownerId, enabledAt: enabledAt.toISOString() },
  });
  return { id: automationId };
}

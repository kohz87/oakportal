import type { AutomationStepRun } from "@/generated/prisma/client";
import { makeAutomationCtx } from "@/lib/ctx/make-automation-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { runInAutomationScope } from "@/lib/automations/run-in-automation-scope";
import { ACTION_ADAPTERS } from "../actions/action-adapters";
import { recordStepPermissions } from "../actions/records/record-step-permissions";
import { assertOwnerMayRun } from "./assert-owner-may-run";
import { classifyStepError } from "./classify-step-error";
import { OwnerCannotRunError } from "./owner-cannot-run-error";
import { pauseAutomationForOwner } from "./pause-automation-for-owner";
import { readRunDefinitionStep } from "./read-run-definition";
import { markStepNeedsAttention } from "./mark-step-needs-attention";
import type { AutomationActionOutput } from "../actions/action-adapter";
import type { StepOutcome } from "./step-outcome";
import { recordStepFailure } from "./record-step-failure";
import { recordStepSuccess } from "./record-step-success";
import { releaseStep } from "./release-step";
import { toStepOutcome } from "./to-step-outcome";

// Runs one claimed step for the automation's owner. Order: the run and automation are read; a paused automation puts the step back to wait; the owner
// must still be a member with the permissions the step needs (else the automation is paused and the step needs a person); the adapter runs
// as the automation's own system ctx, inside the run scope; then the outcome is recorded under the claim.
export async function runClaimedStep(ctx: Ctx, step: AutomationStepRun, now: Date): Promise<StepOutcome> {
  const claimToken = step.claimToken;
  if (!claimToken) return "lost";
  const held = { id: step.id, runId: step.runId, claimToken, attempts: step.attempts };
  // Separate queries: the scoped client refuses relation includes.
  const scoped = getScopedDb(ctx);
  const run = await scoped.automationRun.findFirst({ where: { id: step.runId } });
  const automation = run ? await scoped.automation.findFirst({ where: { id: run.automationId } }) : null;
  const event = run ? await scoped.automationEvent.findFirst({ where: { id: run.eventId }, select: { subjectId: true, trigger: true, formId: true } }) : null;
  if (!run || !automation || !event) return toStepOutcome(await markStepNeedsAttention(ctx, held, "The run for this step no longer exists.", "RUN_MISSING", now));

  if (automation.deletedAt !== null || automation.status === "ARCHIVED") {
    return toStepOutcome(await markStepNeedsAttention(ctx, held, "The automation was archived before this step ran.", "ARCHIVED", now));
  }
  if (automation.status !== "ENABLED") return releaseStep(ctx, step, claimToken, now);

  const planned = readRunDefinitionStep(run.definition, step.position);
  if (!planned) return toStepOutcome(await markStepNeedsAttention(ctx, held, "This step is missing from the run.", "STEP_MISSING", now));

  // The record steps need more when their settings say so (auto-apply), so the list comes from the settings the run kept.
  const permissions = recordStepPermissions(step.actionType, (planned.config ?? {}) as Record<string, unknown>);
  try {
    await assertOwnerMayRun(automation.workspaceId, automation.ownerUserId, permissions);
  } catch (err) {
    if (!(err instanceof OwnerCannotRunError)) throw err;
    await pauseAutomationForOwner(ctx, { automationId: automation.id, runId: run.id, ownerUserId: automation.ownerUserId }, err.message);
    return toStepOutcome(await markStepNeedsAttention(ctx, held, err.message, "OWNER_CANNOT_RUN", now));
  }

  const actionCtx = makeAutomationCtx(
    automation.workspaceId,
    { id: automation.id, name: automation.name, ownerUserId: automation.ownerUserId },
    run.id,
    permissions.map((permission) => permission.resource + ":" + permission.action),
  );
  let output: AutomationActionOutput;
  try {
    output = await runInAutomationScope(run.id, () =>
      ACTION_ADAPTERS[step.actionType]({
        ctx: actionCtx,
        runId: run.id,
        automationId: automation.id,
        ownerUserId: automation.ownerUserId,
        position: step.position,
        config: planned.config,
        subject: { id: event.subjectId, trigger: event.trigger, formId: event.formId },
        effectKey: step.effectKey,
        claim: { stepRunId: step.id, claimToken },
      }),
    );
  } catch (err) {
    return recordStepFailure(ctx, held, claimToken, classifyStepError(err), now);
  }
  return recordStepSuccess(ctx, held, claimToken, output, now);
}

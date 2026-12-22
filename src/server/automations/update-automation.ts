import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toInputJson } from "@/lib/db/to-input-json";
import { ConflictError, ValidationError } from "@/lib/errors";
import { assertNotAgent } from "@/lib/permissions/assert-not-agent";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { rethrowUniqueConflict } from "@/server/contacts/rethrow-unique-conflict";
import { aiReviewRivalMessage } from "./ai-review-rival-message";
import { assertLiveForm } from "./assert-live-form";
import { checkStepDrafts } from "./check-step-drafts";
import { findEnabledAiReviewRival } from "./find-enabled-ai-review-rival";
import { loadAutomation } from "./load-automation";
import { lockFormAutomations } from "./lock-form-automations";
import { parseAutomationConditions } from "./parse-automation-conditions";
import { problemsForConditions } from "./problems-for-conditions";
import { saveAutomationSchema } from "./schemas";

// Saves an automation's whole draft (trigger, form, name, conditions and steps). Only a draft or a paused automation can be changed; a run keeps
// the copy it was matched with, so a later save never changes a run already made. Each save bumps the revision.
export async function updateAutomation(ctx: Ctx, input: unknown): Promise<{ id: string; revision: number }> {
  assertNotAgent(ctx, "Automations can only be changed by a person.");
  const { automationId, ...draft } = parseOrThrow(saveAutomationSchema, input);
  await requirePermission(ctx, "automations", "update");
  const current = await loadAutomation(ctx, automationId);
  if (current.status !== "DRAFT" && current.status !== "PAUSED") throw new ConflictError("Pause this automation before you change it.");
  const forResponses = draft.trigger === "FORM_SUBMITTED";
  const formId = forResponses ? (draft.formId ?? null) : null;
  if (forResponses && formId === null) throw new ValidationError("Choose the form this automation is for.");
  if (formId !== null) await assertLiveForm(ctx, formId);
  const conditions = parseAutomationConditions(draft.conditions);
  if (!forResponses && draft.trigger !== "COMPANY_CREATED" && "groups" in conditions) throw new ValidationError("This trigger has nothing to check. Remove the conditions.");
  const conditionProblems = await problemsForConditions(ctx, draft.trigger, formId, conditions);
  if (conditionProblems.length > 0) throw new ValidationError(conditionProblems.join(" "));
  const steps = checkStepDrafts(draft.trigger, draft.steps);
  const description = draft.description ?? null;
  return getScopedDb(ctx).$transaction(async (tx) => {
    if (formId !== null) await lockFormAutomations(tx, ctx.workspaceId, formId);
    if (formId !== null && steps.some((step) => step.actionType === "AI_REVIEW")) {
      const rival = await findEnabledAiReviewRival(tx, formId, automationId);
      if (rival) throw new ConflictError(aiReviewRivalMessage(rival.name));
    }
    try {
      const done = await tx.automation.updateMany({
        where: { id: automationId, status: { in: ["DRAFT", "PAUSED"] }, deletedAt: null },
        data: { name: draft.name, description, trigger: draft.trigger, formId, conditions: toInputJson(conditions), revision: { increment: 1 } },
      });
      if (done.count !== 1) throw new ConflictError("This automation changed while you were saving. Reload and try again.");
    } catch (err) {
      rethrowUniqueConflict(err, "An automation with this name already exists. Choose another name.");
    }
    await tx.automationStep.deleteMany({ where: { automationId } });
    if (steps.length > 0) {
      await tx.automationStep.createMany({
        data: steps.map((step, position) => ({ workspaceId: ctx.workspaceId, automationId, position, actionType: step.actionType, config: toInputJson(step.config) })),
      });
    }
    await writeAudit(tx, ctx, {
      action: "AUTOMATION_SAVED",
      resource: "automations",
      resourceId: automationId,
      summary: "Saved automation " + draft.name,
      before: { revision: current.revision, status: current.status },
      after: { revision: current.revision + 1, trigger: draft.trigger, formId, steps: steps.map((step) => step.actionType) },
    });
    return { id: automationId, revision: current.revision + 1 };
  });
}

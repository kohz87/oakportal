import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ACTION_LABEL, ACTION_TRIGGERS } from "./automation-labels";
import type { AutomationActionName, AutomationTriggerName } from "./automation-kinds";
import { aiReviewRivalMessage } from "./ai-review-rival-message";
import { findEnabledAiReviewRival } from "./find-enabled-ai-review-rival";
import { parseStepConfig } from "./parse-step-config";
import { problemsForPrepareDocument } from "./problems-for-prepare-document";
import { problemsForStartTask } from "./problems-for-start-task";
import { problemsForHandToScore } from "./problems-for-hand-to-score";

// Problems with the steps for turning on: none, a step that does not fit the trigger, settings that are not valid,
// more than one AI review, and another enabled AI review on the same form.
export async function problemsForSteps(
  ctx: Ctx,
  automation: { id: string; trigger: AutomationTriggerName; formId: string | null },
  steps: { actionType: AutomationActionName; config: unknown }[],
): Promise<string[]> {
  if (steps.length === 0) return ["Add at least one step."];
  const problems: string[] = [];
  for (const [position, step] of steps.entries()) {
    const label = ACTION_LABEL[step.actionType];
    if (!ACTION_TRIGGERS[step.actionType].includes(automation.trigger)) problems.push(label + " does not work with this trigger.");
    else {
      // The document and task checks say themselves what is wrong with their settings.
      if (step.actionType === "PREPARE_DOCUMENT") problems.push(...(await problemsForPrepareDocument(ctx, automation.trigger, step.config)));
      else if (step.actionType === "START_TASK") problems.push(...(await problemsForStartTask(ctx, step.config)));
      else if (step.actionType === "HAND_TO_SCORE") problems.push(...(await problemsForHandToScore(ctx, { trigger: automation.trigger, config: step.config, position, steps })));
      else {
        try {
          parseStepConfig(step.actionType, (step.config ?? {}) as Record<string, unknown>);
        } catch {
          problems.push("The " + label + " settings are not valid. Edit the step and save again.");
        }
      }
    }
  }
  const aiSteps = steps.filter((step) => step.actionType === "AI_REVIEW");
  if (aiSteps.length > 1) problems.push("An automation can have one AI review step. Remove the extra one.");
  if (aiSteps.length > 0 && automation.formId !== null) {
    const rival = await findEnabledAiReviewRival(getScopedDb(ctx), automation.formId, automation.id);
    if (rival) problems.push(aiReviewRivalMessage(rival.name));
  }
  return problems;
}

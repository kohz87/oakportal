import { ValidationError } from "@/lib/errors";
import { ACTION_LABEL, ACTION_TRIGGERS } from "./automation-labels";
import type { AutomationActionName, AutomationTriggerName } from "./automation-kinds";
import { parseStepConfig } from "./parse-step-config";

export interface CheckedStep {
  actionType: AutomationActionName;
  config: Record<string, unknown>;
}

// Checks the steps a builder saved: each fits the trigger, has valid settings, and AI review appears at most once.
// Returns the steps with their settings filled in (defaults included), in the order given.
export function checkStepDrafts(trigger: AutomationTriggerName, steps: { actionType: AutomationActionName; config: Record<string, unknown> }[]): CheckedStep[] {
  const checked = steps.map((step) => {
    if (!ACTION_TRIGGERS[step.actionType].includes(trigger)) {
      throw new ValidationError(ACTION_LABEL[step.actionType] + " does not work with this trigger.");
    }
    const config = parseStepConfig(step.actionType, step.config);
    // A company is chosen for one run on its page, never saved in the automation's settings.
    delete config.chosenCompanyId;
    return { actionType: step.actionType, config };
  });
  if (checked.filter((step) => step.actionType === "AI_REVIEW").length > 1) {
    throw new ValidationError("An automation can have one AI review step. Remove the extra one.");
  }
  return checked;
}

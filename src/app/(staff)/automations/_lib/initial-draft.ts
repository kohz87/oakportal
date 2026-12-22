import type { AutomationDraft, DraftStep } from "./draft-state";
import type { AutomationConditions } from "@/server/automations/automation-conditions-schema";
import type { AutomationActionName, AutomationTriggerName } from "@/server/automations/automation-kinds";

// The draft a saved automation starts from. The builder reads the same fields the save action writes.
export function initialDraft(saved: {
  name: string;
  description: string | null;
  trigger: AutomationTriggerName;
  formId: string | null;
  conditions: unknown;
  steps: { actionType: AutomationActionName; config: unknown }[];
}): AutomationDraft {
  const conditions = (saved.conditions ?? {}) as AutomationConditions;
  const steps: DraftStep[] = saved.steps.map((step) => ({ actionType: step.actionType, config: (step.config ?? {}) as Record<string, unknown> }));
  return { name: saved.name, description: saved.description ?? "", trigger: saved.trigger, formId: saved.formId, conditions, steps };
}

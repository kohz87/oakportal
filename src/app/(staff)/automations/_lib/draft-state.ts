import type { AutomationActionName, AutomationTriggerName } from "@/server/automations/automation-kinds";
import type { AutomationConditions } from "@/server/automations/automation-conditions-schema";

// The builder's state: what is on screen before it is saved. Pure types, shared by the builder and its cards.
export interface DraftStep {
  actionType: AutomationActionName;
  config: Record<string, unknown>;
}

export interface AutomationDraft {
  name: string;
  description: string;
  trigger: AutomationTriggerName;
  formId: string | null;
  conditions: AutomationConditions;
  steps: DraftStep[];
}

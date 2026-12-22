import { TRIGGER_WHEN } from "./automation-labels";
import type { AutomationTriggerName } from "./automation-kinds";

// The opening sentence: "When a response to “Incorporation form” is submitted." Other triggers use their plain sentence.
export function openingSentence(trigger: AutomationTriggerName, formTitle: string | null): string {
  if (trigger !== "FORM_SUBMITTED") return "When " + TRIGGER_WHEN[trigger] + ".";
  return "When a response" + (formTitle ? " to “" + formTitle + "”" : "") + " is submitted.";
}

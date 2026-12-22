import { openingSentence } from "@/server/automations/opening-sentence";
import type { AutomationTriggerName } from "@/server/automations/automation-kinds";

// The trigger as a short line for a card: "When a response to “Intake” is submitted" (no full stop).
export function triggerSentence(trigger: AutomationTriggerName, formTitle: string | null): string {
  return openingSentence(trigger, formTitle).replace(/\.$/, "");
}

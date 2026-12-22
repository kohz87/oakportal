import type { AutomationTriggerName } from "../automation-kinds";
import { evaluateAutomationConditions } from "./evaluate-automation-conditions";
import { automationMayRunForEvent } from "./automation-may-run-for-event";

export interface PlanAutomation {
  id: string;
  name: string;
  status: string;
  trigger: AutomationTriggerName;
  formId: string | null;
  enabledAt: Date | null;
  conditions: unknown;
}

export interface PlanEvent {
  trigger: AutomationTriggerName;
  formId: string | null;
  occurredAt: Date;
  // Set when the write happened inside an automation step (the loop guard). originAutomationName is that automation's name, for the reason.
  originRunId: string | null;
  originAutomationName: string | null;
}

export interface PlannedRun {
  automationId: string;
  conditionsMet: boolean;
  skipReason: string | null;
}

export type EventPlan = { kind: "caused-by"; reason: string } | { kind: "matched"; runs: PlannedRun[] };

// Decides what one event does, from the event, the automations that might listen, and the facts of the subject. Pure: the runner writes the result.
// An event caused by an automation is never matched. Otherwise each enabled automation for this trigger (and form) that was on when the event
// happened gets a run, skipped with a reason when its conditions are not met.
export function planEventRuns(event: PlanEvent, automations: readonly PlanAutomation[], facts: Record<string, unknown>, labels: Record<string, string> = {}): EventPlan {
  if (event.originRunId !== null) {
    return { kind: "caused-by", reason: "Caused by automation " + (event.originAutomationName ?? "another automation") + "." };
  }
  const runs: PlannedRun[] = [];
  for (const automation of automations) {
    if (automation.status !== "ENABLED") continue;
    if (automation.trigger !== event.trigger) continue;
    if ((automation.formId ?? null) !== (event.formId ?? null)) continue;
    if (!automationMayRunForEvent(automation.enabledAt, event.occurredAt)) continue;
    const outcome = evaluateAutomationConditions(automation.conditions, facts, labels);
    runs.push({ automationId: automation.id, conditionsMet: outcome.met, skipReason: outcome.reason });
  }
  return { kind: "matched", runs };
}

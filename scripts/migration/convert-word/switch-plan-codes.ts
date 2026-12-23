import type { TemplateSwitchPlan } from "../../../src/lib/templates/switch/template-switch-types";

// What in a planned switch, either way, is a reason not to make it by itself. A run under way keeps the steps it started with, and would name a template that is off.
export function switchPlanCodes({ automations, stops, runs }: TemplateSwitchPlan): string[] {
  const unfit = automations.some((one) => one.on && one.problems.length > 0);
  return [...(unfit ? ["AUTOMATION_DOES_NOT_FIT"] : stops.length > 0 ? ["SWITCH_STOPPED"] : []), ...(runs > 0 ? ["AUTOMATION_RUN"] : [])];
}

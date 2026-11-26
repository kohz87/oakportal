import { DEADLINE_RULE_PRESETS } from "./deadline-rule-presets";
import type { DeadlineRulePreset } from "./preset-types";

export function findRulePreset(code: string): DeadlineRulePreset | null {
  return Object.prototype.hasOwnProperty.call(DEADLINE_RULE_PRESETS, code)
    ? DEADLINE_RULE_PRESETS[code as keyof typeof DEADLINE_RULE_PRESETS]
    : null;
}

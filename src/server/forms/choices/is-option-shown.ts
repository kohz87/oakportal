import type { RuleTarget } from "../rules/evaluate-field-rule";
import { evaluateFieldRule } from "../rules/evaluate-field-rule";

// True when the option has no show rule, or its rule holds for the answers given.
export function isOptionShown(option: { condition: unknown }, answers: Record<string, unknown>, fields: readonly RuleTarget[]): boolean {
  if (option.condition === null || option.condition === undefined) return true;
  return evaluateFieldRule(option.condition, answers, fields);
}

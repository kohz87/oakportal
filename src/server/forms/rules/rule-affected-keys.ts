import { classifyFieldRule } from "./classify-field-rule";
import type { RuleField } from "./prune-hidden-answers";

// Keys of the questions that carry a show or hide rule (any rule, even one that cannot be checked), plus every question
// from a rule-carrying repeat start through its end. The public form renders these with a rule wrapper.
export function ruleAffectedKeys(fields: readonly RuleField[]): Set<string> {
  const keys = new Set<string>();
  let inSection = false;
  for (const field of fields) {
    const hasRule = classifyFieldRule(field.condition) !== "none";
    if (field.type === "PAGE_BREAK" && field.inputType === "repeat_start" && hasRule) inSection = true;
    if (hasRule || inSection) keys.add(field.key);
    if (field.type === "PAGE_BREAK" && field.inputType === "repeat_end") inSection = false;
  }
  return keys;
}

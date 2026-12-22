import type { SectionRule } from "./oak-node-schemas";
import { RECORD_CODE_CHOICES } from "./record-code-choices";
import { storedRuleValue } from "./stored-rule-value";

// A rule in words: "Nominee director is Yes". A stored code shows as it prints.
export function sectionRuleText(rule: SectionRule, labelOf: (key: string) => string): string {
  if (rule.op === "truthy") return labelOf(rule.field) + " is filled in, and not No";
  const stored = storedRuleValue(rule.field, rule.value);
  const value = RECORD_CODE_CHOICES.get(rule.field)?.find((choice) => choice.value === stored)?.label ?? rule.value;
  return labelOf(rule.field) + (rule.op === "equals" ? " is " : " is not ") + (value || "…");
}

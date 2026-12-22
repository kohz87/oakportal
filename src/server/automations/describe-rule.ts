import type { AutomationRule } from "./automation-conditions-schema";
import { COMPANY_CONDITION_FIELDS } from "./company-condition-fields";

const OPERATOR_WORDS: Record<AutomationRule["operator"], string> = {
  equals: "is",
  not_equals: "is not",
  contains: "contains",
  is_empty: "is empty",
  not_empty: "is not empty",
};

// The plain sentence for one condition: "Entity type is Sole proprietor".
export function describeRule(rule: AutomationRule, questionLabels: Record<string, string>): string {
  const company = COMPANY_CONDITION_FIELDS.find((field) => field.key === rule.fieldKey);
  const key = rule.fieldKey.slice("answer.".length);
  const label = company?.label ?? questionLabels[key] ?? key;
  const word = OPERATOR_WORDS[rule.operator];
  const needsValue = rule.operator === "equals" || rule.operator === "not_equals" || rule.operator === "contains";
  const value = company?.options.find((option) => option.value === rule.value)?.label ?? rule.value ?? "";
  return needsValue ? label + " " + word + " " + value : label + " " + word;
}

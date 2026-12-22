import type { SelectOption } from "@/components/ui";
import type { FieldChoice } from "@/lib/templates/fields/field-spec";
import type { SectionRule } from "@/lib/templates/sections/oak-node-schemas";
import { storedRuleValue } from "@/lib/templates/sections/stored-rule-value";

// The rules a field with a fixed list of answers can have, for one select: each answer and, when there are more than two, anything except
// that answer. A rule the list does not hold (made before the field got its list) is offered as well, so the select always shows the
// rule as it is. An option's value is its place in rules; chosen is the place of the rule itself.
export function ruleAnswerOptions(rule: SectionRule, answers: readonly FieldChoice[]): { rules: SectionRule[]; options: SelectOption[]; chosen: string } {
  const { field } = rule;
  const stored = rule.op === "truthy" ? null : storedRuleValue(field, rule.value);
  const all: { rule: SectionRule; label: string }[] = answers.map(({ value, label }) => ({ rule: { field, op: "equals", value }, label }));
  if (answers.length > 2) all.push(...answers.map(({ value, label }) => ({ rule: { field, op: "notEquals" as const, value }, label: "Anything except " + label })));
  let at = all.findIndex((one) => one.rule.op !== "truthy" && one.rule.op === rule.op && one.rule.value === stored);
  if (at < 0) {
    const answer = answers.find((one) => one.value === stored)?.label ?? (stored || "blank") + " (not in the list)";
    all.push({ rule, label: rule.op === "truthy" ? "Anything but No or blank" : (rule.op === "notEquals" ? "Anything except " : "") + answer });
    at = all.length - 1;
  }
  return { rules: all.map((one) => one.rule), options: all.map(({ label }, index) => ({ value: String(index), label })), chosen: String(at) };
}

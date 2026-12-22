import { evaluateCondition } from "@/lib/templates/oak-doc/evaluate-condition";
import type { OakDocCondition } from "@/lib/templates/oak-doc/oak-doc-types";
import { isRuleField } from "@/lib/templates/sections/is-rule-field";
import { sectionRuleSchema, type SectionRule, type SectionUse } from "@/lib/templates/sections/oak-node-schemas";
import { storedRuleValue } from "@/lib/templates/sections/stored-rule-value";
import { convertedKey } from "./converted-key";

export type ConvertedCondition = { use: SectionUse; rule: SectionRule | null; problem: "no-field" | "never-matches" | null };

// A Word condition as a section's setting. A section whose question is blank falls back to its default, while Word tests the blank itself,
// so the default is what Word decides for a blank. A section's rule on a field stored as a code takes the code and the printed words as the
// same, but Word tests the code: a condition with the printed words never matches there, so its section gets the fixed answer, not a rule.
// A field no rule can test leaves the text always on, to be looked at.
export function convertCondition(condition: OakDocCondition): ConvertedCondition {
  const field = convertedKey(condition.field, null);
  const value = condition.value ?? "";
  const use = evaluateCondition(condition, {}) ? "on" : "off";
  if (condition.operator !== "truthy" && storedRuleValue(field, value) !== value) return { use, rule: null, problem: "never-matches" };
  const rule = sectionRuleSchema.safeParse(condition.operator === "truthy" ? { field, op: "truthy" } : { field, op: condition.operator, value });
  if (!rule.success || !isRuleField(field, new Set())) return { use: "required", rule: null, problem: "no-field" };
  return { use, rule: rule.data, problem: null };
}

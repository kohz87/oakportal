import { evaluateCondition } from "@/lib/templates/oak-doc/evaluate-condition";
import { isItemFieldTag } from "@/lib/templates/oak-doc/is-item-field-tag";
import type { OakDocCondition } from "@/lib/templates/oak-doc/oak-doc-types";
import { personRule } from "@/lib/templates/repeats/person-rule";
import { isPersonRuleField } from "@/lib/templates/repeats/is-person-rule-field";
import { isRuleField } from "@/lib/templates/sections/is-rule-field";
import { sectionRuleSchema, type SectionRepeat, type SectionRule, type SectionUse } from "@/lib/templates/sections/oak-node-schemas";
import { storedRuleValue } from "@/lib/templates/sections/stored-rule-value";
import { convertedKey } from "./converted-key";

export type ConvertedCondition = { use: SectionUse; rule: SectionRule | null; problem: "no-field" | "never-matches" | null };

// A Word condition as a section's setting. A section whose question is blank falls back to its default, while Word tests the blank itself,
// so the default is what Word decides for a blank. A section's rule on a field stored as a code takes the code and the printed words as the
// same, but Word tests the code: a condition with the printed words never matches there, so its section gets the fixed answer, not a rule.
// A field no rule can test leaves the text always on, to be looked at. In a repeated section (repeat), a condition on the person is the section's
// rule per person, which says for whom it prints and not whether it is used.
export function convertCondition(condition: OakDocCondition, repeat: SectionRepeat | null = null): ConvertedCondition {
  const field = convertedKey(condition.field, null);
  const value = condition.value ?? "";
  const use = evaluateCondition(condition, {}) ? "on" : "off";
  if (condition.operator !== "truthy" && storedRuleValue(field, value) !== value) return { use, rule: null, problem: "never-matches" };
  const rule = sectionRuleSchema.safeParse(condition.operator === "truthy" ? { field, op: "truthy" } : { field, op: condition.operator, value });
  if (isItemFieldTag(condition.field)) {
    const own = rule.success && repeat && personRule({ repeat, rule: rule.data });
    return own && isPersonRuleField(own, repeat) ? { use: "required", rule: own, problem: null } : { use: "required", rule: null, problem: "no-field" };
  }
  if (!rule.success || !isRuleField(field, new Set())) return { use: "required", rule: null, problem: "no-field" };
  return { use, rule: rule.data, problem: null };
}

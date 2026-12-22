import { evaluateCondition } from "@/lib/templates/oak-doc/evaluate-condition";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { personRule } from "./person-rule";
import type { RepeatRow } from "./repeat-row";

// Whether a repeated section is printed for this entry of its list: always without a rule per person, else when the entry's values meet it.
export function personRuleHolds(section: Pick<SectionAttrs, "repeat" | "rule">, row: RepeatRow): boolean {
  const rule = personRule(section);
  return !rule || evaluateCondition({ field: rule.field, operator: rule.op, ...(rule.op === "truthy" ? {} : { value: rule.value }) }, row.values);
}

import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import type { SectionRule } from "@/lib/templates/sections/oak-node-schemas";
import { ruleAnswers } from "./rule-answers";

// The rule a field starts with when it is chosen: its first answer when the answers are a list, else "filled in".
export function startRule(field: string, specs: readonly FieldSpec[]): SectionRule {
  const first = ruleAnswers(field, specs)?.[0];
  return first ? { field, op: "equals", value: first.value } : { field, op: "truthy" };
}

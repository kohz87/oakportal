import type { SectionRule } from "./oak-node-schemas";

// A rule in words: "Nominee director is Yes".
export function sectionRuleText(rule: SectionRule, labelOf: (key: string) => string): string {
  if (rule.op === "truthy") return labelOf(rule.field) + " is filled in, and not No";
  return labelOf(rule.field) + (rule.op === "equals" ? " is " : " is not ") + (rule.value || "…");
}

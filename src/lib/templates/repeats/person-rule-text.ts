import { fieldLabel } from "@/lib/labels/field-label";
import type { SectionRule } from "@/lib/templates/sections/oak-node-schemas";
import { PERSON_FIELDS } from "./person-fields";

// A rule per person in words: "companies only", or "only when Role is Managing director".
export function personRuleText(rule: SectionRule): string {
  if (rule.field.endsWith(".isCorporate")) {
    // The record says "Yes" of a company and nothing of a person.
    if (rule.op === "truthy" || rule.value === (rule.op === "equals" ? "Yes" : "")) return "companies only";
    if (rule.value === (rule.op === "equals" ? "" : "Yes")) return "people only";
  }
  const label = Object.values(PERSON_FIELDS).flat().find((field) => field.key === rule.field)?.label ?? fieldLabel(rule.field.replace(/^item\./, ""));
  if (rule.op === "truthy") return "only when " + label + " is filled in, and not No";
  if (rule.value === "") return "only when " + label + (rule.op === "equals" ? " is blank" : " is filled in");
  return "only when " + label + (rule.op === "equals" ? " is " : " is not ") + rule.value;
}

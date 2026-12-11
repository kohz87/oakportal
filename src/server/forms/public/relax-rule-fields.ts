import { ruleAffectedKeys } from "@/server/forms/rules/rule-affected-keys";
import type { PublicFormField } from "./public-form-view";

// Every question of the form, for a page that shows them all. One a rule can affect keeps its required star but is never
// browser-required, because the rule may change what applies.
export function relaxRuleFields(fields: readonly PublicFormField[]): PublicFormField[] {
  const affected = ruleAffectedKeys(fields);
  return fields.map((field) => (affected.has(field.key) ? { ...field, isRequired: false, requiredMark: field.isRequired } : field));
}

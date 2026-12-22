import type { SectionRepeat, SectionRule } from "@/lib/templates/sections/oak-node-schemas";
import { PERSON_FIELDS } from "./person-fields";

// True when a rule per person may test this field: something printed about each entry, or a question answered for each person (item.shares).
// An ID number may only be tested for being there: it is masked everywhere but in print, so comparing it would print other people than were listed.
export function isPersonRuleField(rule: SectionRule, repeat: SectionRepeat): boolean {
  if (rule.field.endsWith(".identificationNumber") && rule.op !== "truthy") return false;
  return rule.field.startsWith("item.") || PERSON_FIELDS[repeat].some((field) => field.key === rule.field);
}

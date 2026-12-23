import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { fieldsInUse } from "@/lib/templates/sections/fields-in-use";
import type { DocumentPlan } from "./section-plan";

// The record fields, and the company's lists it goes through, that one document prints. For a Word template: the company fields it names.
export function documentRecordKeys({ template, decisions, printed }: DocumentPlan): string[] {
  if (template.version === undefined) return template.recordKeys ?? [];
  return [...printed.filter(isCompanyDerivedKey), ...fieldsInUse(template.lists ?? [], decisions).printed];
}

import { fieldLabel } from "@/lib/labels/field-label";
import type { PersonQuestionSpec } from "@/lib/templates/company-answers/company-answer-types";

// The line under a picked person: their other details as the document will print them ("ID number: S••••567D · Address: none on record"), or
// only what they fill in while the values are not known.
export function personDetailsText({ details }: Pick<PersonQuestionSpec, "details">, values: Readonly<Record<string, string>>): string {
  if (!details.every(({ key }) => Object.hasOwn(values, key))) return "Also fills in: " + details.map(({ label }) => label).join(", ") + ".";
  return details.map(({ key }) => fieldLabel(key.split(".").at(-1)!) + ": " + (values[key]!.trim().replace(/\s*\n\s*/g, ", ") || "none on record")).join(" · ");
}

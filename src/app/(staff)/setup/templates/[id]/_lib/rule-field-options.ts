import type { SelectOption } from "@/components/ui";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { fieldLabel } from "@/lib/labels/field-label";
import { PLACEHOLDER_CATALOGUE } from "@/lib/templates/placeholder-catalogue";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { fieldsBySection } from "@/lib/templates/sections/fields-by-section";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

export const NEW_QUESTION = "+new";

// The fields a section's rule may test, for its select: the questions this template asks (in its text or in a rule), the fields filled
// from the records, and a new question.
export function ruleFieldOptions(doc: TiptapNode, specs: readonly FieldSpec[]): SelectOption[] {
  const asked = fieldsBySection(doc).map((use) => use.key).filter((key) => !isCompanyDerivedKey(key));
  return [
    { value: "", label: "No rule" },
    ...asked.map((key) => ({ value: key, label: specs.find((spec) => spec.key === key)?.label ?? fieldLabel(key), group: "Questions in this template" })),
    { value: NEW_QUESTION, label: "A new question…" },
    ...PLACEHOLDER_CATALOGUE.map((entry) => ({ value: entry.key, label: entry.label, group: "From the records" })),
  ];
}

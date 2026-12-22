import type { FieldChoice, FieldSpec } from "@/lib/templates/fields/field-spec";
import { fieldsBySection } from "@/lib/templates/sections/fields-by-section";
import { RECORD_CODE_CHOICES } from "@/lib/templates/sections/record-code-choices";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

const YES_NO: FieldChoice[] = [
  { value: "Yes", label: "Yes" },
  { value: "No", label: "No" },
];

// The answers a field can have when they are a fixed list (a yes or no question, a choice, the entity type), or null when anything can be
// typed. A question that only decides sections is a yes or no until its type says otherwise.
export function ruleAnswers(field: string, specs: readonly FieldSpec[], doc: TiptapNode): readonly FieldChoice[] | null {
  const codes = RECORD_CODE_CHOICES.get(field);
  if (codes) return codes;
  const spec = specs.find((one) => one.key === field);
  if (spec?.type === "boolean") return YES_NO;
  if (spec?.type === "choice" && spec.choices.length > 0) return spec.choices;
  if (spec && spec.source !== "inferred") return null;
  return fieldsBySection(doc).some((use) => use.key === field && use.yesNo) ? YES_NO : null;
}

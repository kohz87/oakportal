import type { FieldChoice, FieldSpec } from "@/lib/templates/fields/field-spec";
import { RECORD_CODE_CHOICES } from "@/lib/templates/sections/record-code-choices";

const YES_NO: FieldChoice[] = [
  { value: "Yes", label: "Yes" },
  { value: "No", label: "No" },
];

// The answers a field can have when they are a fixed list (a yes or no question, a choice, the entity type), or null when anything can be typed.
export function ruleAnswers(field: string, specs: readonly FieldSpec[]): readonly FieldChoice[] | null {
  const codes = RECORD_CODE_CHOICES.get(field);
  if (codes) return codes;
  const spec = specs.find((one) => one.key === field);
  if (spec?.type === "boolean") return YES_NO;
  return spec?.type === "choice" && spec.choices.length > 0 ? spec.choices : null;
}

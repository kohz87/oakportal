import { fieldLabel } from "@/lib/labels/field-label";
import { personQuestionLabel } from "@/lib/templates/company-answers/person-question-label";
import { OPTION_TYPES, type FieldSpec, type FieldType } from "./field-spec";
import { fieldExtras } from "./field-extras";
import { inferFieldType } from "./infer-field-type";
import { asFieldType } from "./as-field-type";
import { parseFieldChoices } from "./parse-field-choices";
import { isListDefinition } from "./is-list-definition";
import { settingMatchesEntry } from "./setting-matches-entry";
import { YES_NO_CHOICES } from "./yes-no-choices";

// Stored Oakcloud types that are a real type. "text" is not: Oakcloud stores a time as text, so the key decides.
const STORED_TYPES: readonly FieldType[] = ["date", "number", "currency", "boolean", "textarea"];

// One spec per key, in order. The template's definition of a key (when it has one) sets the type; a key with no definition, or a
// definition with no usable type, is inferred from its key and label. One that says no more than text and only decides sections (FieldUse.yesNo) is
// a choice of Yes and No: printed as picked, so its rules compare the same as for typed text. A person question is named after the person. Structural list entries and per-person entries are skipped.
export function readFieldSpecs(placeholders: unknown, keys: readonly string[]): FieldSpec[] {
  const entries = (Array.isArray(placeholders) ? placeholders : []).filter(
    (entry): entry is Record<string, unknown> =>
      !!entry && typeof entry === "object" && !isListDefinition(entry) && (entry as { fieldKind?: unknown }).fieldKind !== "personField",
  );
  const specs = keys.map((key): FieldSpec => {
    const entry = entries.find((item) => settingMatchesEntry(item, key));
    const choices = parseFieldChoices(entry?.options);
    const setType = asFieldType(entry?.valueType);
    const label = typeof entry?.label === "string" && entry.label.trim() ? entry.label.trim() : setType === "person" ? personQuestionLabel(key) : fieldLabel(key);
    if (setType) {
      return { key, label, type: setType, choices: OPTION_TYPES.includes(setType) ? choices : [], source: "set" };
    }
    if (choices.length > 0) {
      const contact = entry?.fieldKind === "contact";
      const mapped = contact ? choices.map((choice) => ({ value: choice.label, label: choice.label })) : choices;
      return { key, label, type: "choice", choices: mapped, source: "stored" };
    }
    const storedType = asFieldType(entry?.type);
    if (storedType && STORED_TYPES.includes(storedType)) {
      return { key, label, type: storedType, choices: [], source: "stored" };
    }
    const inferred = inferFieldType(key, label);
    if (entry?.yesNo === true && inferred === "text") return { key, label, type: "choice", choices: [...YES_NO_CHOICES], source: "inferred" };
    return { key, label, type: inferred, choices: [], source: "inferred" };
  });
  const isYear = (key: string) => entries.some((item) => item.documentYear === true && settingMatchesEntry(item, key));
  return specs.map((spec) => ({ ...spec, ...(isYear(spec.key) ? { documentYear: true as const } : {}), ...fieldExtras(entries.find((item) => settingMatchesEntry(item, spec.key))) }));
}

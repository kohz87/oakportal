import type { FieldType } from "@/lib/templates/fields/field-spec";
import { mergeFieldSettings, type FieldSetting } from "@/lib/templates/fields/merge-field-settings";
import { readFieldSpecs } from "@/lib/templates/fields/read-field-specs";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import type { ConvertedField } from "./conversion-report-schema";
import { personFieldBase } from "./person-field-base";

// The new template's field definitions, with the type and choices each question had in the Word template. The name of a picked person asks
// for that person. A type Word only guessed is left to be guessed again. Fields the records or a list fill are not touched.
export function convertedPlaceholders(prepared: unknown, wordPlaceholders: unknown, fields: readonly ConvertedField[]): unknown[] {
  const settings = new Map<string, FieldSetting>();
  const labelled = new Map<string, { value: string; label: string }[]>();
  for (const field of fields) {
    const person = personFieldBase(field);
    if (person && field.key === person.base + ".name") {
      settings.set(field.key, { key: field.key, valueType: "person", options: person.groups });
      continue;
    }
    if (person || field.list !== null || isCompanyDerivedKey(field.key)) continue;
    const [spec] = readFieldSpecs(wordPlaceholders, [field.tag]);
    if (!spec || spec.source === "inferred") continue;
    settings.set(field.key, { key: field.key, valueType: spec.type satisfies FieldType, options: spec.choices.map((choice) => choice.value) });
    if (spec.choices.some((choice) => choice.label !== choice.value)) labelled.set(field.key, spec.choices);
  }
  return mergeFieldSettings(prepared, [...settings.values()]).map((entry) => {
    const choices = labelled.get(String((entry as { key?: unknown }).key));
    return choices ? { ...(entry as object), options: choices } : entry;
  });
}

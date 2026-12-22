import { asFieldType } from "./as-field-type";
import { mergeFieldSettings } from "./merge-field-settings";
import { parseFieldChoices } from "./parse-field-choices";

// The question list rebuilt from a template's text, with what was set on the Field types card (the type, and which question holds the
// financial year) carried over from the stored list by key. A question that is gone from the text takes its settings with it.
export function keepFieldSettings(rebuilt: readonly unknown[], stored: unknown): unknown[] {
  const keys = new Set(rebuilt.map((entry) => (entry as { key: string }).key));
  const settings = (Array.isArray(stored) ? stored : []).flatMap((entry) => {
    const record = entry as { key?: unknown; valueType?: unknown; options?: unknown; documentYear?: unknown } | null;
    const valueType = asFieldType(record?.valueType);
    const documentYear = record?.documentYear === true;
    if (typeof record?.key !== "string" || !keys.has(record.key) || !(valueType || documentYear)) return [];
    return [{ key: record.key, valueType: valueType ?? null, options: valueType ? parseFieldChoices(record.options).map((choice) => choice.value) : [], documentYear }];
  });
  return mergeFieldSettings(rebuilt, settings);
}

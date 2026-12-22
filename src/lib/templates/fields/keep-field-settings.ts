import { asFieldType } from "./as-field-type";
import { mergeFieldSettings } from "./merge-field-settings";
import { parseFieldChoices } from "./parse-field-choices";

// The question list rebuilt from a template's text, with the types set on the Field types card carried over from the stored list by key.
// A question that is gone from the text takes its type with it.
export function keepFieldSettings(rebuilt: readonly unknown[], stored: unknown): unknown[] {
  const keys = new Set(rebuilt.map((entry) => (entry as { key: string }).key));
  const settings = (Array.isArray(stored) ? stored : []).flatMap((entry) => {
    const record = entry as { key?: unknown; valueType?: unknown; options?: unknown } | null;
    const valueType = asFieldType(record?.valueType);
    return typeof record?.key === "string" && keys.has(record.key) && valueType ? [{ key: record.key, valueType, options: parseFieldChoices(record.options).map((choice) => choice.value) }] : [];
  });
  return mergeFieldSettings(rebuilt, settings);
}

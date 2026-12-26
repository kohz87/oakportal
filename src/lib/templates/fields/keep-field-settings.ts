import { fieldLabel } from "@/lib/labels/field-label";
import { asFieldType } from "./as-field-type";
import { mergeFieldSettings } from "./merge-field-settings";
import { parseFieldChoices } from "./parse-field-choices";

// The question list rebuilt from a template's text, with what was set on the Field types card (the type, and which question holds the
// financial year) and a name of its own carried over from the stored list by key. A question that is gone from the text takes its settings with it.
export function keepFieldSettings(rebuilt: readonly unknown[], stored: unknown): unknown[] {
  const keys = new Set(rebuilt.map((entry) => (entry as { key: string }).key));
  const settings = (Array.isArray(stored) ? stored : []).flatMap((entry) => {
    const record = entry as { key?: unknown; valueType?: unknown; options?: unknown; documentYear?: unknown } | null;
    const valueType = asFieldType(record?.valueType);
    const documentYear = record?.documentYear === true;
    if (typeof record?.key !== "string" || !keys.has(record.key) || !(valueType || documentYear)) return [];
    return [{ key: record.key, valueType: valueType ?? null, options: valueType ? parseFieldChoices(record.options) : [], documentYear }];
  });
  const names = new Map((Array.isArray(stored) ? stored : []).flatMap((entry) => {
    const { key, label } = (entry ?? {}) as { key?: unknown; label?: unknown };
    return typeof key === "string" && typeof label === "string" && label.trim() !== "" && label.trim() !== fieldLabel(key) ? [[key, label.trim()] as const] : [];
  }));
  return mergeFieldSettings(rebuilt, settings).map((entry) => {
    const label = names.get((entry as { key: string }).key);
    return label === undefined ? entry : { ...(entry as object), label };
  });
}

import { fieldLabel } from "@/lib/labels/field-label";
import { asFieldType } from "./as-field-type";
import { ownKind } from "@/lib/templates/own-fields/own-kind";
import { fieldExtras } from "./field-extras";
import { mergeFieldSettings } from "./merge-field-settings";
import { parseFieldChoices } from "./parse-field-choices";

// The question list rebuilt from a template's text, with what was set on the Field types card (the type, and which question holds the
// financial year) and a name, a line under its box and a usual answer of its own carried over from the stored list by key. A question that is gone from the text takes its settings with it. What a field made in the
// text is (own), the text says itself.
export function keepFieldSettings(rebuilt: readonly unknown[], stored: unknown): unknown[] {
  const keys = new Set(rebuilt.map((entry) => (entry as { key: string }).key));
  const made = new Set(rebuilt.filter((entry) => (entry as { own?: unknown }).own === true).map((entry) => (entry as { key: string }).key));
  const isOwn = (entry: unknown) => (entry as { own?: unknown } | null)?.own === true;
  const settings = (Array.isArray(stored) ? stored : []).flatMap((entry) => {
    const record = entry as { key?: unknown; valueType?: unknown; options?: unknown; documentYear?: unknown } | null;
    const valueType = isOwn(entry) || made.has(String(record?.key)) ? null : asFieldType(record?.valueType);
    const documentYear = record?.documentYear === true;
    if (typeof record?.key !== "string" || !keys.has(record.key) || !(valueType || documentYear)) return [];
    if (made.has(record.key)) return [{ key: record.key, ...ownKind(rebuilt, record.key)!, documentYear }];
    return [{ key: record.key, valueType: valueType ?? null, options: valueType ? parseFieldChoices(record.options) : [], documentYear }];
  });
  const names = new Map((Array.isArray(stored) ? stored : []).filter((entry) => !isOwn(entry)).flatMap((entry) => {
    const { key, label } = (entry ?? {}) as { key?: unknown; label?: unknown };
    if (typeof key !== "string" || made.has(key)) return [];
    return [[key, { ...(typeof label === "string" && label.trim() !== "" && label.trim() !== fieldLabel(key) ? { label: label.trim() } : {}), ...fieldExtras(entry) }] as const];
  }));
  // What a list that came with a Word file asks about each person: the text holds only the keys.
  const about = (entry: unknown) => { const one = (entry ?? {}) as Record<string, unknown>; return one.fieldKind === "personField" ? one.repeaterTag + "|" + one.key : null; };
  const said = new Set(rebuilt.map(about));
  const people = (Array.isArray(stored) ? stored : []).filter((entry) => about(entry) !== null && !isOwn(entry) && !said.has(about(entry)));
  return [...mergeFieldSettings(rebuilt, settings).map((entry) => {
    const name = names.get((entry as { key: string }).key);
    return name && Object.keys(name).length > 0 ? { ...(entry as object), ...name } : entry;
  }), ...people];
}

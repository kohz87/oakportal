import type { OakDocPersonField, OakDocPersonFieldType } from "./person-field-types";

const KEY = /^[A-Za-z_][A-Za-z0-9_]*$/;
const TYPES: readonly OakDocPersonFieldType[] = ["number", "currency", "date"];

// The per-person questions a template's stored field list defines (Oakcloud's "personField" entries): label, kind of answer, whether it is
// required and what it must add up to. Keyed "<section tag>|<key>". A damaged entry is ignored.
export function readPersonFieldDefinitions(placeholders: unknown): Map<string, OakDocPersonField> {
  const found = new Map<string, OakDocPersonField>();
  if (!Array.isArray(placeholders)) return found;
  for (const entry of placeholders) {
    if (typeof entry !== "object" || entry === null) continue;
    const record = entry as Record<string, unknown>;
    if (record.fieldKind !== "personField" || typeof record.key !== "string" || !record.key.startsWith("item.") || typeof record.repeaterTag !== "string") continue;
    const key = record.key.slice(5);
    if (!KEY.test(key)) continue;
    const type = TYPES.find((candidate) => candidate === record.type) ?? "text";
    const totalOf = typeof record.totalOf === "string" && KEY.test(record.totalOf) && (type === "number" || type === "currency") ? record.totalOf : null;
    found.set(record.repeaterTag + "|" + key, {
      key,
      label: typeof record.label === "string" && record.label.trim() ? record.label.trim() : "",
      type,
      required: record.required === true,
      totalOf,
      ...(record.own === true ? { made: true as const } : {}),
      ...(record.own === true && record.optional !== true ? { needed: true as const } : {}),
      ...(record.corporateOnly === true || key === "authorised_signatory" ? { corporateOnly: true } : {}),
    });
  }
  return found;
}

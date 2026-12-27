import { isRecord } from "@/lib/db/is-record";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { readFieldSpecs } from "@/lib/templates/fields/read-field-specs";

// What a template asks about each person of its lists ("item.shares"), from its question list, as the fields that are asked once are read (read-field-specs.ts), which leaves these out.
export function itemSpecs(placeholders: unknown): FieldSpec[] {
  return (Array.isArray(placeholders) ? placeholders : []).flatMap((entry) => (isRecord(entry) && entry.fieldKind === "personField" && typeof entry.key === "string" ? readFieldSpecs([{ ...entry, fieldKind: "field" }], [entry.key]) : []));
}

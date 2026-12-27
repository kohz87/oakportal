import { isRecord } from "@/lib/db/is-record";
import type { LiveItemFields } from "@/lib/live-doc/live-state-schema";
import { asFieldType } from "@/lib/templates/fields/as-field-type";

// What a template's question list says of the fields somebody made that are asked about each person, for a live document to keep: their names, what is asked, and whether they may stay blank.
export function itemFields(placeholders: unknown): LiveItemFields {
  return Object.fromEntries(
    (Array.isArray(placeholders) ? placeholders : []).flatMap((entry) => {
      if (!isRecord(entry) || entry.own !== true || entry.fieldKind !== "personField" || typeof entry.key !== "string" || typeof entry.label !== "string") return [];
      const type = asFieldType(entry.valueType);
      return [[entry.key, { label: entry.label, ...(type ? { type } : {}), ...(entry.optional === true ? { optional: true as const } : {}) }]];
    }),
  );
}

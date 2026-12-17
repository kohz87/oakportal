import { formatFieldValue } from "@/lib/templates/fields/format-field-value";
import { inferFieldType } from "@/lib/templates/fields/infer-field-type";
import { fieldLabel } from "@/lib/labels/field-label";

// A saved draft's value as the Saved drafts card shows it. A draft keeps no types, so a stored calendar date is known by its shape.
export function draftValueText(key: string, value: string): string {
  const type = /^\d{4}-\d{2}-\d{2}$/.test(value) ? "date" : inferFieldType(key, fieldLabel(key));
  return formatFieldValue(value, type).text;
}

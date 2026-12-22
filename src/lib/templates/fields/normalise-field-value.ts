import { isoFromText } from "@/lib/templates/oak-doc/iso-from-text";
import { formatTimeText } from "@/lib/time/format-time-text";
import type { FieldSpec } from "./field-spec";

// The value a control holds for a value typed or saved as text: a date as ISO, an amount without commas or "S$", yes or no as
// "Yes" or "No", a time as "2:30 pm". Anything unreadable comes back unchanged.
export function normaliseFieldValue(spec: FieldSpec, value: string): string {
  const typed = value.trim();
  if (spec.type === "date") return isoFromText(typed) ?? value;
  if (spec.type === "number" || spec.type === "currency") {
    const body = typed.replace(/^S\$/i, "").replace(/,/g, "").trim();
    return /^[+-]?\d+(\.\d+)?$/.test(body) ? body : value;
  }
  if (spec.type === "boolean") {
    const word = typed.toLowerCase();
    if (word === "yes" || word === "true" || word === "1") return "Yes";
    if (word === "no" || word === "false" || word === "0") return "No";
    return value;
  }
  if (spec.type === "time") return formatTimeText(typed);
  return value;
}

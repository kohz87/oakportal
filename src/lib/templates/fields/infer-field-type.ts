import { isTimeKey } from "@/lib/time/is-time-key";
import type { FieldType } from "./field-spec";
import { isDateKey } from "./is-date-key";

// The type a field is given when neither Oakportal nor the template sets one. Deliberately narrow: a key that ends in "date" is a
// date, "time" a time, "price", "amount", "consideration" or "fee(s)" (or a label with "(S$)") an amount, "_shares" or "_count" a number.
// Everything else is text, so a guess never blocks a value.
export function inferFieldType(key: string, label: string): FieldType {
  if (key === "resolution.items") return "textarea";
  if (isDateKey(key) || /_date$/.test(key)) return "date";
  if (isTimeKey(key)) return "time";
  if (label.includes("(S$)") || /(^|[._])(.*_)?(price|amount|consideration|fees?)$/i.test(key)) return "currency";
  if (/(_shares|_count)$|(^|\.)shares$/.test(key)) return "number";
  return "text";
}

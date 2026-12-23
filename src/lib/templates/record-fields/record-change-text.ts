import { formatFieldValue } from "@/lib/templates/fields/format-field-value";
import { formatPatternDate } from "@/lib/templates/oak-doc/format-pattern-date";
import { isoFromText } from "@/lib/templates/oak-doc/iso-from-text";
import { recordFieldType } from "./record-field-type";

// What a changed record value prints, in the record's own style: a date as "1 Dec 2026" with its ISO date, a year end as "31 Dec". The page and
// the documents both use this. Text that does not parse comes back as typed; recordChangeProblem refuses it.
export function recordChangeText(key: string, typed: string): { text: string; iso?: string } {
  const type = recordFieldType(key);
  if (type === "date") return formatFieldValue(typed, "date");
  // A leap year, so that 29 Feb is a day.
  const yearEnd = type === "yearEnd" ? isoFromText(typed.trim() + " 2024") : null;
  return { text: (yearEnd && formatPatternDate(yearEnd, "d MMM")) || typed.trim() };
}

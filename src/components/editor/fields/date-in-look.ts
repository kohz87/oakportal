import type { ASKED_DATE_LOOKS } from "@/lib/templates/field-look/asked-date-looks";
import { formatPatternDate } from "@/lib/templates/oak-doc/format-pattern-date";

// A day as it prints in one of the looks a date can have.
export function dateInLook(day: string, look: (typeof ASKED_DATE_LOOKS)[number]): string {
  return look.map((part) => ("words" in part ? part.words : formatPatternDate(day, part.pattern))).join("");
}

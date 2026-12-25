import { formatPatternDate } from "@/lib/templates/oak-doc/format-pattern-date";
import type { FieldLook } from "./field-look-types";

// What the tooltip of a date field adds when a day or month under 10 prints with a zero before it: "dd" and "d" are both "(25)" on the page. "" for any other field.
export function leadingZeroWords(look: FieldLook | null): string {
  const example = look?.date ? formatPatternDate("2026-03-05", look.date) : undefined;
  return example && /(?<!\d)0\d/.test(example) ? ", with a leading zero: " + example : "";
}

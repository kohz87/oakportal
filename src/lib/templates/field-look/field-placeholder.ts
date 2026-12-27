import { formatPatternDate } from "@/lib/templates/oak-doc/format-pattern-date";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import type { FieldLook } from "./field-look-types";
import { printFieldLook } from "./print-field-look";

// A day no one takes for a month, so "25", "December" and "2026" each say which part of the date prints.
const EXAMPLE = "2026-12-25";

// What stands for a field without a value in a template: its plain name in the letters it prints in, and for a date with a look of its own that look by an example,
// "Resolution date (December)", so that three places of one date are told apart. name: what somebody called it (own-fields/).
export function fieldPlaceholder(key: string, look: FieldLook | null, name = ruleFieldLabel(key)): string {
  const example = look?.date ? formatPatternDate(EXAMPLE, look.date) : undefined;
  return printFieldLook(name + (example ? " (" + example + ")" : ""), look && { ...look, date: null });
}

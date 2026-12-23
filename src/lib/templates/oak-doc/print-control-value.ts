import { applyFieldCase } from "./apply-field-case";
import { formatPatternDate } from "./format-pattern-date";
import type { TitleOptions } from "./read-title-options";

// A value as a field of a Word file prints it, in the date pattern and the case the field asks for. The filled file and the page that shows
// it beforehand both use this. isoDate: the calendar date behind the value, when it is one.
export function printControlValue(value: string, style: TitleOptions, isoDate?: string): string {
  const dated = isoDate && style.dateFormat ? formatPatternDate(isoDate, style.dateFormat) : undefined;
  return applyFieldCase(dated ?? value, style.textCase);
}

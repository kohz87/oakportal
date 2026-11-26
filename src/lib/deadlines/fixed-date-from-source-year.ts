import { assertInteger } from "./assert-integer";
import { formatDateOnly } from "./format-date-only";
import { daysInMonth } from "./days-in-month";
import { parseDateOnly } from "./parse-date-only";
import type { DateOnly } from "./types";
import { ValidationError } from "@/lib/errors";

// A fixed calendar date in the source date's year plus an offset. Does not clamp: an invalid
// configured date (for example 30 February) is an error, not a quietly moved date.
export function fixedDateFromSourceYear(sourceDate: DateOnly, yearOffset: number, month: number, day: number): DateOnly {
  assertInteger(yearOffset, "yearOffset");
  const targetYear = parseDateOnly(sourceDate).year + yearOffset;
  if (targetYear < 1 || targetYear > 9999 || month < 1 || month > 12 || day < 1 || day > daysInMonth(targetYear, month)) {
    throw new ValidationError("Fixed calendar date is not a real Gregorian date", { month: [String(month)], day: [String(day)] });
  }
  return formatDateOnly({ year: targetYear, month, day });
}

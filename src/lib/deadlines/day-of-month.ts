import { ValidationError } from "@/lib/errors";
import { assertInteger } from "./assert-integer";
import { daysInMonth } from "./days-in-month";
import { formatDateOnly } from "./format-date-only";
import { parseDateOnly } from "./parse-date-only";
import type { DateOnly } from "./types";

// The given day in the month of the date, clamped to the month length.
export function dayOfMonth(value: DateOnly, day: number): DateOnly {
  assertInteger(day, "day");
  if (day < 1 || day > 31) throw new ValidationError("Day of month must be between 1 and 31", { day: [String(day)] });
  const parts = parseDateOnly(value);
  return formatDateOnly({ year: parts.year, month: parts.month, day: Math.min(day, daysInMonth(parts.year, parts.month)) });
}

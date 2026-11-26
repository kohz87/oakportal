import { assertInteger } from "./assert-integer";
import { dateOnlyFromUtc } from "./date-only-from-utc";
import { daysInMonth } from "./days-in-month";
import { parseDateOnly } from "./parse-date-only";
import type { DateOnly } from "./types";
import { utcDate } from "./utc-date";

// Adds calendar months, clamping the day to the target month (31 Jan + 1 month = 28/29 Feb).
export function addMonthsClamped(value: DateOnly, amount: number): DateOnly {
  assertInteger(amount, "amount");
  const parts = parseDateOnly(value);
  const index = parts.year * 12 + (parts.month - 1) + amount;
  const year = Math.floor(index / 12);
  const monthIndex = index - year * 12;
  const day = Math.min(parts.day, daysInMonth(year, monthIndex + 1));
  return dateOnlyFromUtc(utcDate(year, monthIndex, day));
}

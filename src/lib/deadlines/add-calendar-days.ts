import { assertInteger } from "./assert-integer";
import { dateOnlyFromUtc } from "./date-only-from-utc";
import { parseDateOnly } from "./parse-date-only";
import type { DateOnly } from "./types";
import { utcDate } from "./utc-date";

export function addCalendarDays(value: DateOnly, amount: number): DateOnly {
  assertInteger(amount, "amount");
  const parts = parseDateOnly(value);
  return dateOnlyFromUtc(utcDate(parts.year, parts.month - 1, parts.day + amount));
}

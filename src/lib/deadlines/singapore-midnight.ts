import { parseDateOnly } from "./parse-date-only";
import { SINGAPORE_OFFSET_MS } from "./singapore-offset-ms";
import type { DateOnly } from "./types";
import { utcDate } from "./utc-date";

// The instant of midnight in Singapore on a calendar date (16:00 UTC the previous day).
export function singaporeMidnight(value: DateOnly): Date {
  const parts = parseDateOnly(value);
  return new Date(utcDate(parts.year, parts.month - 1, parts.day).getTime() - SINGAPORE_OFFSET_MS);
}

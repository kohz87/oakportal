import { ValidationError } from "@/lib/errors";
import { formatDateOnly } from "./format-date-only";
import type { DateOnly } from "./types";

// Reads a UTC-backed Date as a calendar date. Callers build the Date with utcDate().
export function dateOnlyFromUtc(value: Date): DateOnly {
  const year = value.getUTCFullYear();
  if (year < 1 || year > 9999) {
    throw new ValidationError("Date is outside the supported range", { date: [String(year)] });
  }
  return formatDateOnly({ year, month: value.getUTCMonth() + 1, day: value.getUTCDate() });
}

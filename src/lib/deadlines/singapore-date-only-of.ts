import { ValidationError } from "@/lib/errors";
import { dateOnlyFromUtc } from "./date-only-from-utc";
import { SINGAPORE_OFFSET_MS } from "./singapore-offset-ms";
import type { DateOnly } from "./types";
import { utcDate } from "./utc-date";

// The Singapore calendar date of an instant. Independent of the process time zone.
export function singaporeDateOnlyOf(value: Date): DateOnly {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
    throw new ValidationError("Date is invalid", { date: ["invalid"] });
  }
  const shifted = new Date(value.getTime() + SINGAPORE_OFFSET_MS);
  return dateOnlyFromUtc(utcDate(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()));
}

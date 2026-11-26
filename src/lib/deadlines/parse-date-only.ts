import { daysInMonth } from "./days-in-month";
import { invalidDateOnlyError } from "./invalid-date-only-error";
import type { DateOnly, DateOnlyParts } from "./types";

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

// Validates a YYYY-MM-DD string as a real Gregorian date and returns its parts.
export function parseDateOnly(value: DateOnly): DateOnlyParts {
  const match = DATE_ONLY_PATTERN.exec(value);
  if (!match) throw invalidDateOnlyError(value);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    throw invalidDateOnlyError(value);
  }
  return { year, month, day };
}

import { addMonthsClamped } from "./add-months-clamped";
import { compareDateOnly } from "./compare-date-only";
import { daysInMonth } from "./days-in-month";
import { formatDateOnly } from "./format-date-only";
import { parseDateOnly } from "./parse-date-only";
import type { DateOnly } from "./types";

// Places a recurring month/day landmark (for example a financial year end) on the first
// anniversary on or after the period start. The landmark has no year of its own.
export function alignAnnualLandmark(landmark: { day: number; month: number }, periodStart: DateOnly): DateOnly {
  const start = parseDateOnly(periodStart);
  const candidate = formatDateOnly({
    year: start.year,
    month: landmark.month,
    day: Math.min(landmark.day, daysInMonth(start.year, landmark.month)),
  });
  return compareDateOnly(candidate, periodStart) < 0 ? addMonthsClamped(candidate, 12) : candidate;
}

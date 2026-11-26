import { addMonthsClamped } from "./add-months-clamped";
import { assertInteger } from "./assert-integer";
import { daysInMonth } from "./days-in-month";
import { formatDateOnly } from "./format-date-only";
import { parseDateOnly } from "./parse-date-only";
import type { DateOnly } from "./types";

// For statutory rules where a month-end source means the end of the target month (IRAS ECI:
// 30 September + 3 months is 31 December). A source that is not a month end clamps as usual.
export function addMonthsMonthEnd(value: DateOnly, amount: number): DateOnly {
  assertInteger(amount, "amount");
  const parts = parseDateOnly(value);
  if (parts.day !== daysInMonth(parts.year, parts.month)) return addMonthsClamped(value, amount);
  const firstOfTarget = parseDateOnly(addMonthsClamped(formatDateOnly({ year: parts.year, month: parts.month, day: 1 }), amount));
  return formatDateOnly({
    year: firstOfTarget.year,
    month: firstOfTarget.month,
    day: daysInMonth(firstOfTarget.year, firstOfTarget.month),
  });
}

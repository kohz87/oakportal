import { addCalendarDays } from "./add-calendar-days";
import { assertBusinessDayOrdinal } from "./assert-business-day-ordinal";
import { isBusinessDay } from "./is-business-day";
import { MissingDeadlineInputError } from "./missing-deadline-input-error";
import { daysBetween } from "./days-between";
import type { DateOnly } from "./types";

// The ordinal-th business day on or before the period end, within the period (1 = last).
export function businessDayFromEnd(periodStart: DateOnly, periodEnd: DateOnly, ordinal: number, holidays: ReadonlySet<DateOnly>, weekendDays?: readonly number[]): DateOnly {
  assertBusinessDayOrdinal(ordinal);
  const span = daysBetween(periodStart, periodEnd);
  let candidate = periodEnd;
  let found = 0;
  for (let offset = 0; offset <= span; offset += 1) {
    if (isBusinessDay(candidate, holidays, weekendDays)) {
      found += 1;
      if (found === ordinal) return candidate;
    }
    if (offset < span) candidate = addCalendarDays(candidate, -1);
  }
  throw new MissingDeadlineInputError("Business day " + ordinal + " from the end does not fall inside the period");
}


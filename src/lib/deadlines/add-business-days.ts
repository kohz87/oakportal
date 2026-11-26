import { addCalendarDays } from "./add-calendar-days";
import { ValidationError } from "@/lib/errors";
import { assertInteger } from "./assert-integer";
import { isBusinessDay } from "./is-business-day";
import type { DateOnly } from "./types";

export const MAX_SEARCH_DAYS = 100000;

// Moves by business days in either direction. Zero returns the input unchanged.
export function addBusinessDays(value: DateOnly, amount: number, holidays: ReadonlySet<DateOnly>, weekendDays?: readonly number[]): DateOnly {
  assertInteger(amount, "amount");
  if (amount === 0) return value;
  const direction = amount > 0 ? 1 : -1;
  let remaining = Math.abs(amount);
  let candidate = value;
  for (let steps = 0; steps < MAX_SEARCH_DAYS && remaining > 0; steps += 1) {
    candidate = addCalendarDays(candidate, direction);
    if (isBusinessDay(candidate, holidays, weekendDays)) remaining -= 1;
  }
  if (remaining > 0) throw new ValidationError("Business-day movement exceeded the search bound");
  return candidate;
}

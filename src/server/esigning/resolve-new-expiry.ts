import { DAY_MS } from "@/lib/time/ms-constants";
import { ValidationError } from "@/lib/errors";
import { pickedExpiryDate } from "./picked-expiry-date";
import type { SetEnvelopeScheduleInput } from "./set-envelope-schedule-schema";

type ExpiryChoice = NonNullable<SetEnvelopeScheduleInput["expiry"]>;

// The expiry an envelope gets from a staff choice, checked against the rules: a day count runs from the current expiry (from now
// when there is none); a picked date means 23:59 Singapore time that day; "never" is null. A new date must be in the future,
// later than the current expiry, and within a year of today.
export function resolveNewExpiry(choice: ExpiryChoice, current: Date | null, now: Date): Date | null {
  if (choice.kind === "never") return null;
  const value = choice.kind === "days" ? new Date((current ?? now).getTime() + choice.days * DAY_MS) : pickedExpiryDate(choice.date);
  if (value.getTime() <= now.getTime()) throw new ValidationError("Choose a date in the future.");
  if (current !== null && value.getTime() <= current.getTime()) throw new ValidationError("Choose a date later than the current expiry.");
  if (value.getTime() > now.getTime() + 365 * DAY_MS) throw new ValidationError("Choose a date within a year from today.");
  return value;
}


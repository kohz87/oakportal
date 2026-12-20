import { ValidationError } from "@/lib/errors";
import { isRealDayKey } from "@/lib/time/is-real-day-key";

// The last moment of a Singapore calendar day (UTC+8), as an instant. Used for a draft's new last day.
export function extendDayEnd(dayKey: string): Date {
  if (!isRealDayKey(dayKey)) throw new ValidationError("Choose a real date.");
  return new Date(dayKey + "T23:59:59.999+08:00");
}

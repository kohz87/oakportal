import { singaporeMidnight } from "./singapore-midnight";
import { storedDayKey } from "./stored-day-key";

// A stored day (UTC midnight) to Singapore midnight of the same calendar day, the form the date engine takes.
export function toSgMidnight(stored: Date): Date {
  return singaporeMidnight(storedDayKey(stored));
}

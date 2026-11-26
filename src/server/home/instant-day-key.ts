import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { toStoredDate } from "@/lib/deadlines/to-stored-date";

// "YYYY-MM-DD" of the Singapore day an instant falls on.
export function instantDayKey(instant: Date): string {
  return storedDayKey(toStoredDate(instant));
}

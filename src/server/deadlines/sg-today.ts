import { toStoredDate } from "./to-stored-date";

// Today in Singapore, in the stored date-only convention.
export function sgToday(now: Date = new Date()): Date {
  return toStoredDate(now);
}

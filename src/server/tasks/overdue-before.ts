import { toStoredDate } from "@/lib/deadlines/to-stored-date";

// Due dates before this day are overdue.
export function overdueBefore(now: Date): Date {
  return toStoredDate(now);
}

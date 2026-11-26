import { toStoredDate } from "@/lib/deadlines/to-stored-date";
import { endOfWeek } from "./end-of-week";

// Today through the Sunday of this week.
export function dueThisWeekRange(now: Date): { gte: Date; lte: Date } {
  const today = toStoredDate(now);
  return { gte: today, lte: endOfWeek(today) };
}

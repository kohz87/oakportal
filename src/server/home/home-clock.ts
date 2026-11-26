import { sgToday } from "@/lib/deadlines/sg-today";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { dueThisWeekRange } from "@/server/tasks/due-this-week-range";

export interface HomeClock {
  now: Date;
  today: Date;
  todayKey: string;
  week: { gte: Date; lte: Date };
}

// The moment a Home page is built. Today and this week use the stored date-only convention (Singapore days).
export function makeHomeClock(now: Date): HomeClock {
  const today = sgToday(now);
  return { now, today, todayKey: storedDayKey(today), week: dueThisWeekRange(now) };
}

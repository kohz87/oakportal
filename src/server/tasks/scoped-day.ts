import { MS_PER_DAY } from "@/lib/time/format-constants";
import { singaporeParts } from "@/lib/time/singapore-parts";

// The Singapore calendar day of a moment, as the date-only value Prisma stores for @db.Date (UTC midnight of that day).
export function singaporeDay(now: Date): Date {
  const p = singaporeParts(now);
  return new Date(Date.UTC(p.year, p.month - 1, p.day));
}

// "2026-11-27" to the date-only value. Read as a calendar day, so no Singapore offset is applied.
export function parseDateOnly(day: string): Date {
  return new Date(day + "T00:00:00Z");
}

export function addDays(day: Date, days: number): Date {
  return new Date(day.getTime() + days * MS_PER_DAY);
}

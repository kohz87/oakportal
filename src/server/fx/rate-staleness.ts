import { daysBetween } from "@/lib/deadlines/days-between";

// MAS end-of-month rates arrive once a month, so a newest rate older than this many days means a month was missed.
export const RATES_STALE_AFTER_DAYS = 45;

// How old the newest rate is on a given day, and whether that is too old. No rate at all counts as stale.
export function rateStaleness(latestDayKey: string | null, todayDayKey: string): { daysOld: number | null; stale: boolean } {
  if (!latestDayKey) return { daysOld: null, stale: true };
  const daysOld = Math.max(0, daysBetween(latestDayKey, todayDayKey));
  return { daysOld, stale: daysOld > RATES_STALE_AFTER_DAYS };
}

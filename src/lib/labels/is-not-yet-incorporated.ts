import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";

// True when a company's incorporation date is after today (Singapore), so it cannot be "Live" yet. Only a label: the stored status
// is left as it is. Takes the stored date (or its text); blank or unreadable gives false.
export function isNotYetIncorporated(date: Date | string | null | undefined, now: Date = new Date()): boolean {
  if (!date) return false;
  const day = date instanceof Date ? (Number.isNaN(date.getTime()) ? "" : storedDayKey(date)) : date.trim().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && day > singaporeDayKey(now);
}

export const NOT_YET_INCORPORATED_TEXT = "Not yet incorporated";

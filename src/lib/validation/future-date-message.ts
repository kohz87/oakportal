import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";

// Warns (never blocks) when a day that has to be in the past, such as a date of incorporation, is after today in Singapore. Takes a
// "YYYY-MM-DD" day. Blank or unreadable text gives no warning.
export function futureDateMessage(value: string | null | undefined, now: Date = new Date()): string | null {
  const day = (value ?? "").trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  return day > singaporeDayKey(now) ? "That date has not come yet. Check it is right." : null;
}

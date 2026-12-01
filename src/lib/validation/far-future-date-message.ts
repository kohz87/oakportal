import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";

const YEARS_AHEAD = 5;

// Warns (never blocks) when a date is more than five years after today in Singapore. Takes a "YYYY-MM-DD" day, or a
// date-and-time starting with one ("2035-01-01T09:00"). Blank or unreadable text gives no warning.
export function farFutureDateMessage(value: string | null | undefined, now: Date = new Date()): string | null {
  const day = (value ?? "").trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const today = singaporeDayKey(now);
  const limit = String(Number(today.slice(0, 4)) + YEARS_AHEAD) + today.slice(4);
  return day > limit ? "That date is more than 5 years away. Check it is right." : null;
}

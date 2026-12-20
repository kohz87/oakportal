// Reads one fixed date bound of a date question: "today" means the day given, a real day key means itself, anything else
// (blank, text, a day that does not exist, a number) means no bound.
import { isRealDayKey } from "@/lib/time/is-real-day-key";

export function resolveDayBound(value: unknown, today: string): string | undefined {
  if (typeof value !== "string") return undefined;
  const text = value.trim();
  if (text.toLowerCase() === "today") return today;
  return isRealDayKey(text) ? text : undefined;
}

import { formatDate } from "@/lib/time/format-date";
import { realDay } from "@/lib/time/real-day";

// Days written as 2026-12-31 inside a text the app made, as the app shows days: "31 Dec 2026". A number that is no real day stays.
export function plainDays(text: string): string {
  return text.replace(/\b\d{4}-\d{2}-\d{2}\b/g, (day) => {
    const date = realDay(day);
    return date ? formatDate(date) : day;
  });
}

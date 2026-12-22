import { formatDate } from "@/lib/time/format-date";

// "Register data as of 21 Dec 2026", or null when the date is missing or not a date.
export function formatNameCheckDataAsOf(dataAsOf: string | null): string | null {
  if (!dataAsOf) return null;
  const date = new Date(dataAsOf);
  if (Number.isNaN(date.getTime())) return null;
  return "Register data as of " + formatDate(date);
}

import { formatDate } from "@/lib/time/format-date";

// "25 Nov 2026" in Singapore time, or "Not set" when there is no date. Date-only strings such as "2013-11-27" work.
export function dateText(value: Date | string | null | undefined): string {
  if (!value) return "Not set";
  return formatDate(value instanceof Date ? value : new Date(value));
}

import { formatDate } from "@/lib/time/format";

// "25 Nov 2026" in Singapore time, or null when there is no date.
export function dateText(value: Date | null): string | null {
  return value ? formatDate(value) : null;
}

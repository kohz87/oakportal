import { formatDate } from "@/lib/time/format-date";

// A link's expiry: "15 Dec 2026" (Singapore time), the year always shown.
export function formatExpiryDate(d: Date): string {
  return formatDate(d);
}

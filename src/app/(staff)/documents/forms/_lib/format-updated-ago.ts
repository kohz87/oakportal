import { formatDate } from "@/lib/time/format-date";

// The form header's "updated 25 Nov 2026": the plain date, the same as every other date.
export function formatUpdatedAgo(updatedAt: Date): string {
  return formatDate(updatedAt);
}

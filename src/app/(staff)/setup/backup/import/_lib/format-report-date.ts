import { formatDateTime } from "@/lib/time/format";

// A report's createdAt as a Singapore date and time; the raw text when it is not a date.
export function formatReportDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : formatDateTime(date);
}

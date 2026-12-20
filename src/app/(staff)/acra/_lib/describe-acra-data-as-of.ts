import { formatDate } from "@/lib/time/format";

// The "data as of" day of the collection in Singapore time, or "" when it is missing or not a date.
export function describeAcraDataAsOf(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : formatDate(date);
}

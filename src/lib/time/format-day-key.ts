import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { formatDate } from "./format-date";

// A "YYYY-MM-DD" day key as "25 Nov 2026" (Singapore calendar day), or an empty string when there is none.
// The key is read as the UTC midnight Prisma stores for a @db.Date column, which is the same calendar day in Singapore.
export function formatDayKey(dayKey: string | null | undefined): string {
  if (!dayKey) return "";
  return formatDate(dayKeyToDbDate(dayKey));
}

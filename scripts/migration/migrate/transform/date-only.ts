import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { toDayKey } from "./to-day-key";

export { toDayKey };

// The value Prisma stores in a @db.Date column for a day key: UTC midnight of that day.
export function toDateOnlyColumn(value: unknown): Date | null {
  const key = toDayKey(value);
  return key === null ? null : dayKeyToDbDate(key);
}

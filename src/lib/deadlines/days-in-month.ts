import { utcDate } from "./utc-date";

// month is 1-based (1 = January).
export function daysInMonth(year: number, month: number): number {
  return utcDate(year, month, 0).getUTCDate();
}

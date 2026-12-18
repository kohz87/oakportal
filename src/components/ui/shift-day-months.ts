import { pad2 } from "@/lib/time/pad-2";

// Moves a "YYYY-MM-DD" day by whole months. The day of the month is kept, or cut to the last day of the target month
// (31 Jan + 1 month is 28 or 29 Feb). Pure arithmetic: no time zone is involved.
export function shiftDayMonths(day: string, months: number): string {
  const monthIndex = Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1 + months;
  const year = Math.floor(monthIndex / 12);
  const month = monthIndex - year * 12 + 1;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const dayOfMonth = Math.min(Number(day.slice(8, 10)), lastDay);
  return String(year).padStart(4, "0") + "-" + pad2(month) + "-" + pad2(dayOfMonth);
}

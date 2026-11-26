import { splitMonth } from "./split-month";

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "Nov 2026"
export function monthLabel(monthKey: string): string {
  const [year, month] = splitMonth(monthKey);
  return MONTH_NAMES[month - 1] + " " + String(year);
}

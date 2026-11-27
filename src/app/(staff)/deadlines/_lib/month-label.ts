import { splitMonth } from "./split-month";

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// "November 2026"
export function monthLabel(monthKey: string): string {
  const [year, month] = splitMonth(monthKey);
  return MONTH_NAMES[month - 1] + " " + String(year);
}

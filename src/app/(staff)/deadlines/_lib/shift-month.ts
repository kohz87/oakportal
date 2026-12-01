import { splitMonth } from "./split-month";

// The "YYYY-MM" month this many months after (or, when negative, before) the given one.
export function shiftMonth(monthKey: string, delta: number): string {
  const [year, month] = splitMonth(monthKey);
  const index = year * 12 + (month - 1) + delta;
  return String(Math.floor(index / 12)).padStart(4, "0") + "-" + String((index % 12) + 1).padStart(2, "0");
}

import type { DayRange } from "./day-range";
import { splitMonth } from "./split-month";

// The "YYYY-MM" keys a range touches, in order.
export function monthKeysIn(range: DayRange): string[] {
  const keys: string[] = [];
  const last = range.to.slice(0, 7);
  let key = range.from.slice(0, 7);
  while (key !== "" && key <= last) {
    keys.push(key);
    const [year, month] = splitMonth(key);
    key = month === 12 ? String(year + 1) + "-01" : String(year) + "-" + String(month + 1).padStart(2, "0");
  }
  return keys;
}

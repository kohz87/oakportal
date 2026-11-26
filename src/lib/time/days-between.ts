import { MS_PER_DAY } from "./format-constants";
import { singaporeParts } from "./singapore-parts";

// Whole Singapore calendar days from a to b (negative if b is earlier).
export function daysBetween(a: Date, b: Date): number {
  const dayNumber = (d: Date): number => {
    const p = singaporeParts(d);
    return Math.round(Date.UTC(p.year, p.month - 1, p.day) / MS_PER_DAY);
  };
  return dayNumber(b) - dayNumber(a);
}

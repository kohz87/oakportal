import { DAY_MS } from "@/lib/time/ms-constants";

// Whole days from one "YYYY-MM-DD" day key to another (negative when the second is earlier).
export function dayKeyDifference(from: string, to: string): number {
  return Math.round((Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / DAY_MS);
}

import { dueWindowEnd } from "./due-window-end";

export type BillingTimingState = "UPCOMING" | "DUE" | "OVERDUE";

// Day keys are YYYY-MM-DD in Asia/Singapore, so plain string order is date order. Only OPEN occurrences have a state:
// before today is Overdue, today up to 14 days ahead is Due, later is Upcoming.
export function deriveBillingTiming(status: string, expectedDayKey: string, todayDayKey: string): BillingTimingState | null {
  if (status !== "OPEN") return null;
  if (expectedDayKey < todayDayKey) return "OVERDUE";
  if (expectedDayKey <= dueWindowEnd(todayDayKey)) return "DUE";
  return "UPCOMING";
}

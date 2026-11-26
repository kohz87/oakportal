export type BillingTimingState = "UPCOMING" | "DUE" | "OVERDUE";

// Day keys are YYYY-MM-DD in Asia/Singapore, so plain string order is date order.
// Only OPEN occurrences have a timing state.
export function deriveBillingTiming(status: string, expectedDayKey: string, todayDayKey: string): BillingTimingState | null {
  if (status !== "OPEN") return null;
  if (expectedDayKey > todayDayKey) return "UPCOMING";
  if (expectedDayKey === todayDayKey) return "DUE";
  return "OVERDUE";
}

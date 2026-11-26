import { addCalendarDays } from "@/lib/deadlines/add-calendar-days";
import { BILLING_DUE_WINDOW_DAYS } from "../billing-constants";

// The last day that still counts as Due: today plus the due window, as a day key.
export function dueWindowEnd(todayDayKey: string): string {
  return addCalendarDays(todayDayKey, BILLING_DUE_WINDOW_DAYS);
}

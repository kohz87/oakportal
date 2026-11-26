import type { BillingStatusTab } from "../billing-constants";
import { dueWindowEnd } from "../timing/due-window-end";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";

// The expected-date bounds that make a tab a date slice of the open rows, or null for tabs with no date rule.
// Overdue: before today. Due: today to today + 14 days. Upcoming: after today + 14 days.
export function timingDateFilter(tab: BillingStatusTab, todayDayKey: string): { gte?: Date; lte?: Date; lt?: Date; gt?: Date } | null {
  const today = dayKeyToDbDate(todayDayKey);
  const windowEnd = dayKeyToDbDate(dueWindowEnd(todayDayKey));
  if (tab === "overdue") return { lt: today };
  if (tab === "due") return { gte: today, lte: windowEnd };
  if (tab === "upcoming") return { gt: windowEnd };
  return null;
}

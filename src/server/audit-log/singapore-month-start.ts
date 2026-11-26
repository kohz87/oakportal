import { singaporeParts } from "@/lib/time/singapore-parts";

// The first instant of the current month in Asia/Singapore.
export function singaporeMonthStart(now: Date): Date {
  const p = singaporeParts(now);
  return new Date(String(p.year) + "-" + String(p.month).padStart(2, "0") + "-01T00:00:00+08:00");
}

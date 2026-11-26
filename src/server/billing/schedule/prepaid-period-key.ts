import type { BillingFrequency } from "@/generated/prisma/client";

// The stable key of one prepaid period, e.g. "2026-03", "2026-Q1", "2026-H2", "2026" or "ONE_TIME:2026-04-01".
export function prepaidPeriodKey(cadence: BillingFrequency, periodStartDayKey: string, oneTimeStartDayKey: string): string {
  const year = periodStartDayKey.slice(0, 4);
  const month = Number(periodStartDayKey.slice(5, 7));
  switch (cadence) {
    case "MONTHLY":
      return periodStartDayKey.slice(0, 7);
    case "QUARTERLY":
      return year + "-Q" + String(Math.floor((month - 1) / 3) + 1);
    case "SEMI_ANNUALLY":
      return year + "-H" + (month <= 6 ? "1" : "2");
    case "ANNUALLY":
      return year;
    case "ONE_TIME":
      return "ONE_TIME:" + oneTimeStartDayKey;
    default:
      return "";
  }
}

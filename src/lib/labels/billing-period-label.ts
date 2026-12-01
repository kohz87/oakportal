import { formatDayKey } from "@/lib/time/format-day-key";

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHLY = /^(\d{4})-(0[1-9]|1[0-2])$/;
const QUARTERLY = /^(\d{4})-Q([1-4])$/;
const HALF_YEARLY = /^(\d{4})-H([12])$/;
const ASSESSMENT = /^YA(\d{4})$/;
const ONE_TIME = /^ONE_TIME:(\d{4}-\d{2}-\d{2})$/;

// A billing period key as words: "2026-03" is "Mar 2026", "2026-Q1" is "Q1 2026", "2026-H2" is "2nd half 2026", "YA2026" is
// "Year of assessment 2026", "ONE_TIME:2026-04-01" is "One time, 1 Apr 2026". A year ("2026") and anything else stay as they are.
export function billingPeriodLabel(key: string): string {
  const month = MONTHLY.exec(key);
  if (month) return SHORT_MONTHS[Number(month[2]) - 1]! + " " + month[1];
  const quarter = QUARTERLY.exec(key);
  if (quarter) return "Q" + quarter[2] + " " + quarter[1];
  const half = HALF_YEARLY.exec(key);
  if (half) return (half[2] === "1" ? "1st" : "2nd") + " half " + half[1];
  const assessment = ASSESSMENT.exec(key);
  if (assessment) return "Year of assessment " + assessment[1];
  const once = ONE_TIME.exec(key);
  if (once) return "One time, " + formatDayKey(once[1]);
  return key;
}

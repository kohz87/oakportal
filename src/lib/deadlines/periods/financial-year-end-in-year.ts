import type { DateOnly } from "@/lib/deadlines/types";
import { daysInMonth } from "@/lib/deadlines/days-in-month";

// The FYE landmark in a given year. A day past the month's length (29 Feb in a common year) is read as the
// month end, so leap-year FYEs stay month ends instead of drifting to 28 February for ever.
export function financialYearEndInYear(year: number, month: number, day: number): DateOnly {
  const lastDay = daysInMonth(year, month);
  return String(year).padStart(4, "0") + "-" + String(month).padStart(2, "0") + "-" + String(Math.min(day, lastDay)).padStart(2, "0");
}

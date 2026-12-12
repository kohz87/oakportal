import { formatDayKey } from "@/lib/time/format-day-key";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import { dayKeyDifference } from "./day-key-difference";

// The second line of an overdue task row (due today or earlier): when it was due, then the company (short name, or "Internal" with none).
export function taskRowContext(companyName: string | null, dayKey: string, todayKey: string): string {
  const when = dayKeyDifference(dayKey, todayKey) > 0 ? "Was due " + formatDayKey(dayKey) : "Due today";
  return when + " · " + (companyName ? shortCompanyName(companyName) : "Internal");
}

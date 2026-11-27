import { formatDate } from "@/lib/time/format";
import { shortFilingLabel } from "../../deadlines/_lib/short-filing-label";
import { dayDate } from "./day-date";

export type NextDeadlineFields = {
  nextDeadlineDay: string | null;
  nextDeadlineRuleCode: string | null;
  nextDeadlineRuleName: string | null;
};

// The Next deadline cell (mockup): "AGM, 31 Dec 2026", "AR overdue" once past due, "None" when nothing is open.
export function nextDeadlineLabel(row: NextDeadlineFields, todayKey: string): string {
  if (!row.nextDeadlineDay) return "None";
  const filing = shortFilingLabel(row.nextDeadlineRuleCode, row.nextDeadlineRuleName);
  if (row.nextDeadlineDay < todayKey) return filing + " overdue";
  return filing + ", " + formatDate(dayDate(row.nextDeadlineDay));
}

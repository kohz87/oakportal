import { deadlineNeedsCheck } from "@/lib/deadlines/deadline-needs-check";

type SortableDeadline = {
  companyName: string | null;
  ruleCode: string | null;
  ruleName: string | null;
  milestoneKey: string;
  periodKey: string | null;
  dueDay: string;
  status: string;
  timing: string | null;
  filingStatusUnconfirmed?: boolean | null;
  periodProvisional?: boolean | null;
};

// What a deadline row sorts on under a column key. The status sorts by urgency (the order the Status column words imply), not by
// alphabet: Overdue, Due today, Pending filing, To be confirmed, Filed, Waived, Cancelled. Filing sorts by rule code, which
// puts the short names in alphabetical order (AGM, AR, ECI, Form C).
export function deadlineSortValue(row: SortableDeadline, key: string): unknown {
  if (key === "company") return row.companyName?.toLowerCase() ?? null;
  if (key === "deadline") return row.ruleCode ?? row.ruleName ?? row.milestoneKey;
  if (key === "period") return row.periodKey;
  if (key === "due") return row.dueDay;
  if (row.status === "COMPLETED") return 4;
  if (row.status === "WAIVED") return 5;
  if (row.status === "CANCELLED") return 6;
  if (row.timing === "OVERDUE") return 0;
  if (deadlineNeedsCheck(row)) return 3;
  return row.timing === "DUE_TODAY" ? 1 : 2;
}

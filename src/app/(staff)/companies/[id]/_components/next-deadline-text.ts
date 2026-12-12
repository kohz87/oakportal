import { deadlineNextAction } from "@/lib/deadlines/deadline-next-action";
import { dateText } from "@/lib/labels/date-text";
import { shortFilingLabel } from "../../../deadlines/_lib/short-filing-label";

export interface NextDeadlineTextInput {
  ruleCode?: string | null;
  ruleName?: string | null;
  timing: string | null;
  dueDay: string;
  periodProvisional?: boolean | null;
  filingStatusUnconfirmed?: boolean | null;
  filingResponsibility?: string | null;
}

// One service's next deadline in a line: its short name, then its due date ("was due" when overdue), then the next step when that is not the filing itself.
export function nextDeadlineText(next: NextDeadlineTextInput): string {
  const action = deadlineNextAction(next);
  return (
    shortFilingLabel(next.ruleCode ?? null, next.ruleName ?? null) +
    (next.timing === "OVERDUE" ? ", was due " : ", ") +
    dateText(next.dueDay) +
    (action.kind === "file" ? "" : " · " + action.label)
  );
}

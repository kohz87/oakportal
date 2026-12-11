import { shortCompanyName } from "@/lib/labels/short-company-name";
import { formatDate } from "@/lib/time/format";
import type { PillTone } from "@/components/ui";
import { deadlineHref } from "./deadline-href";
import { deadlineNextAction, type DeadlineNextAction } from "@/lib/deadlines/deadline-next-action";
import { deadlineNeedsCheck } from "@/lib/deadlines/deadline-needs-check";
import { deadlineStatusView } from "./deadline-status-view";
import type { DeadlineSearch } from "./parse-deadline-search";
import { periodLabel } from "./period-label";
import { shortFilingLabel } from "./short-filing-label";
import { responsibilityLabel } from "./responsibility-label";

// The fields a deadline list row needs, as the list service returns them.
export type DeadlineListRow = {
  id: string;
  companyName: string | null;
  serviceName: string | null;
  milestoneKey: string;
  ruleName?: string | null;
  periodKey: string | null;
  yearOfAssessment?: number | null;
  filingStatusUnconfirmed?: boolean;
  ruleCode?: string | null;
  dueDay: string;
  ownerName: string | null;
  filingResponsibility: string | null;
  status: string;
  timing: string | null;
  periodProvisional?: boolean;
};

export type DeadlineTableRow = {
  id: string;
  status: string;
  action: string;
  href: string;
  company: string;
  service: string;
  deadline: string;
  period: string;
  provisional: boolean;
  due: string;
  owner: string;
  responsibility: string;
  statusLabel: string;
  statusTone: PillTone;
  next: DeadlineNextAction;
};

// One table row, with the text already formatted and the link that opens its drawer.
export function toDeadlineTableRow(row: DeadlineListRow, search: DeadlineSearch): DeadlineTableRow {
  const view = deadlineStatusView(row.status, row.timing, deadlineNeedsCheck(row));
  return {
    id: row.id,
    status: row.status,
    action: row.status,
    href: deadlineHref(search, { deadline: row.id }),
    company: row.companyName ? shortCompanyName(row.companyName) : "Unknown client",
    service: row.serviceName ?? "No service",
    deadline: row.ruleCode || row.ruleName ? shortFilingLabel(row.ruleCode ?? null, row.ruleName ?? null) : row.milestoneKey,
    period: periodLabel(row.periodKey, row.yearOfAssessment, row.ruleCode ?? null),
    provisional: row.periodProvisional === true,
    due: formatDate(new Date(row.dueDay + "T00:00:00.000Z")),
    owner: row.ownerName ?? "Unassigned",
    responsibility: responsibilityLabel(row.filingResponsibility),
    statusLabel: view.label,
    statusTone: view.tone,
    next: deadlineNextAction(row),
  };
}

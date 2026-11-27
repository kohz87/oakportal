import { formatDate } from "@/lib/time/format";
import type { PillTone } from "@/components/ui";
import { deadlineHref } from "./deadline-href";
import { deadlineStatusView } from "./deadline-status-view";
import type { DeadlineSearch } from "./parse-deadline-search";
import { responsibilityLabel } from "./responsibility-label";

// The fields a deadline list row needs, as the list service returns them.
export type DeadlineListRow = {
  id: string;
  companyName: string | null;
  serviceName: string | null;
  milestoneKey: string;
  ruleName?: string | null;
  periodKey: string | null;
  dueDay: string;
  ownerName: string | null;
  filingResponsibility: string | null;
  status: string;
  timing: string | null;
};

export type DeadlineTableRow = {
  id: string;
  href: string;
  company: string;
  service: string;
  deadline: string;
  period: string;
  due: string;
  owner: string;
  responsibility: string;
  statusLabel: string;
  statusTone: PillTone;
};

// One table row, with the text already formatted and the link that opens its drawer.
export function toDeadlineTableRow(row: DeadlineListRow, search: DeadlineSearch): DeadlineTableRow {
  const view = deadlineStatusView(row.status, row.timing);
  return {
    id: row.id,
    href: deadlineHref(search, { deadline: row.id }),
    company: row.companyName ?? "Unknown client",
    service: row.serviceName ?? "No service",
    deadline: row.ruleName ?? row.milestoneKey,
    period: row.periodKey ?? "—",
    due: formatDate(new Date(row.dueDay + "T00:00:00.000Z")),
    owner: row.ownerName ?? "Unassigned",
    responsibility: responsibilityLabel(row.filingResponsibility),
    statusLabel: view.label,
    statusTone: view.tone,
  };
}

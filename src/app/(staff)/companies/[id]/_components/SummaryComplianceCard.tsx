import Link from "next/link";
import { shortFilingLabel } from "../../../deadlines/_lib/short-filing-label";
import { periodLabel } from "../../../deadlines/_lib/period-label";
import { Card, ListRow, Pill } from "@/components/ui";
import { deadlineStatusView } from "../../../deadlines/_lib/deadline-status-view";
import { fyeLabel } from "@/lib/labels/fye-label";
import { dateText } from "@/lib/labels/date-text";
import type { CompanyView } from "./company-view";
import type { OverviewData } from "./load-overview-data";

export interface SummaryComplianceCardProps {
  view: CompanyView;
  data: OverviewData;
  className?: string;
}

// "Compliance" (mockup): the open filings built from the year end, each with its status, and a link to the matrix.
export function SummaryComplianceCard({ view, data, className }: SummaryComplianceCardProps) {
  const c = view.company;
  const fye = fyeLabel(c.financialYearEndDay, c.financialYearEndMonth);
  const rows = data.deadlines ?? [];
  const hasActiveService = (data.services ?? []).some((s) => s.status === "ACTIVE");
  return (
    <Card title="Compliance" subtitle={fye ? "Built from the " + fye + " year end" : "Built from the year end"} className={className} actions={<Link href="/deadlines">Matrix</Link>}>
      <div className="list">
        {rows.slice(0, 4).map((d) => {
          const status = deadlineStatusView(d.status, d.timing);
          return (
            <ListRow
              key={d.id}
              href={"/deadlines?deadline=" + d.id}
              title={shortFilingLabel(d.ruleCode ?? null, d.ruleName ?? "Deadline") + (d.periodKey ? ", " + periodLabel(d.periodKey, null, d.ruleCode ?? null) : "")}
              subtitle={"Due " + dateText(d.dueDay)}
              right={<Pill tone={status.tone}>{status.label}</Pill>}
            />
          );
        })}
        {rows.length === 0 ? <div className="empty">{hasActiveService ? "No open deadlines." : "No open deadlines yet. They appear once this company has a service with deadline rules."}</div> : null}
      </div>
    </Card>
  );
}

import Link from "next/link";
import { shortFilingName } from "@/lib/labels/short-filing-name";
import { Card, ListRow, Pill } from "@/components/ui";
import { deadlineStatusView } from "../../../deadlines/_lib/deadline-status-view";
import { fyeLabel } from "@/lib/labels/fye-label";
import { dateText } from "@/lib/labels/date-text";
import type { CompanyView } from "./company-view";
import type { OverviewData } from "./load-overview-data";

export interface SummaryComplianceCardProps {
  view: CompanyView;
  data: OverviewData;
}

// "Compliance" (mockup): the open filings built from the year end, each with its status, and a link to the matrix.
export function SummaryComplianceCard({ view, data }: SummaryComplianceCardProps) {
  const c = view.company;
  const fye = fyeLabel(c.financialYearEndDay, c.financialYearEndMonth);
  const rows = data.deadlines ?? [];
  return (
    <Card title="Compliance" subtitle={fye ? "Built from the " + fye + " year end" : "Built from the year end"} actions={<Link href="/deadlines">Matrix</Link>}>
      <div className="list">
        {rows.slice(0, 4).map((d) => {
          const status = deadlineStatusView(d.status, d.timing);
          return (
            <ListRow
              key={d.id}
              href={"/deadlines?deadline=" + d.id}
              title={shortFilingName(d.ruleName ?? "Deadline") + (d.periodKey ? ", " + d.periodKey : "")}
              subtitle={"Due " + dateText(d.dueDay)}
              right={<Pill tone={status.tone}>{status.label}</Pill>}
            />
          );
        })}
        {rows.length === 0 ? <div className="empty">No deadlines</div> : null}
      </div>
    </Card>
  );
}

import Link from "next/link";
import { Card, ListRow } from "@/components/ui";
import { toBillingRowView } from "@/app/(staff)/money/billing/_lib/to-billing-row-view";
import { formatMoneyCents } from "@/lib/time/format-money-cents";
import { openBillingSummary } from "./open-billing-summary";
import type { OverviewData } from "./load-overview-data";

export interface SummaryBillingCardProps {
  companyId: string;
  data: OverviewData;
  className?: string;
}

const SHOWN_ROWS = 4;

// "Billing" (overview): what is open to bill, the next few open rows and a link to the Billing tab. Hidden without billing access.
export function SummaryBillingCard({ companyId, data, className }: SummaryBillingCardProps) {
  if (!data.billing) return null;
  const href = "/companies/" + companyId + "?tab=billing";
  const summary = openBillingSummary(data.billing);
  const rows = data.billing
    .filter((item) => item.status === "OPEN")
    .slice(0, SHOWN_ROWS)
    .map(toBillingRowView);
  return (
    <Card
      title="Billing"
      subtitle={summary.count > 0 ? formatMoneyCents(summary.cents, "SGD") + " across " + summary.count + (summary.count === 1 ? " open occurrence" : " open occurrences") : undefined}
      className={className}
      actions={<Link href={href}>All billing</Link>}
    >
      <div className="list">
        {rows.length === 0 ? <div className="empty">Nothing open to bill</div> : null}
        {rows.map((row) => (
          <ListRow key={row.id} href={href} title={row.serviceName} subtitle={row.feeDescription + " · " + row.periodLabel} right={row.amountLabel} />
        ))}
      </div>
    </Card>
  );
}

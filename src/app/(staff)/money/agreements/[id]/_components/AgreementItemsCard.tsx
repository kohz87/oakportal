import { Card, DataTable, type DataColumn } from "@/components/ui";
import { formatMoneyCents } from "@/lib/time/format";
import { dateText } from "@/lib/labels/date-text";
import type { AgreementItemView, AgreementView } from "@/server/agreements/to-agreement-view";

// No column takes all the room that is left, and the names have a class of their own (money-line), so they wrap and are never cut.
const COLUMNS: DataColumn<AgreementItemView>[] = [
  { key: "variantName", label: "Service", render: (row) => <b className="money-line">{row.variantName}</b> },
  { key: "familyName", label: "Family", render: (row) => <span className="money-line">{row.familyName}</span> },
  { key: "startDate", label: "Starts", width: "nowrap", render: (row) => dateText(row.startDate) },
  {
    key: "feeLines",
    label: "Fees",
    render: (row) => (
      <span>
        {row.feeLines.map((fee) => (
          <span key={fee.id} className="money-line">
            {fee.companyName} · {fee.description} · {formatMoneyCents(fee.amountCents, fee.currency)}
          </span>
        ))}
      </span>
    ),
  },
];

// The services on a signed or cancelled agreement, read-only. Drafts use the editor instead.
export function AgreementItemsCard({ view }: { view: AgreementView }) {
  return (
    <Card title="Services" subtitle={view.items.length + (view.items.length === 1 ? " service" : " services")}>
      <DataTable columns={COLUMNS} rows={view.items} rowKey={(row) => row.id} emptyText="No services on this agreement" />
    </Card>
  );
}

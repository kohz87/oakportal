import { ButtonLink, Card, DataTable, EmptyState, Pill, type DataColumn } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { listCompanyBilling } from "@/server/billing/list/list-company-billing";
import { toBillingRowView, type BillingRowView } from "@/app/(staff)/money/billing/_lib/to-billing-row-view";

export interface BillingTabProps {
  companyId: string;
}

const COLUMNS: DataColumn<BillingRowView>[] = [
  { key: "feeDescription", label: "Fee line", render: (row) => <span className="stack"><b>{row.serviceName}</b><span className="mut">{row.feeDescription}</span></span> },
  { key: "periodLabel", label: "Period" },
  { key: "expectedLabel", label: "Expected", width: "nowrap" },
  { key: "statusLabel", label: "Status", render: (row) => <Pill tone={row.statusTone}>{row.statusLabel}</Pill> },
  { key: "amountLabel", label: "Amount", numeric: true, width: "nowrap" },
];

// The company's Billing tab: its billing occurrences, read-only. The full list is one click away.
export async function BillingTab({ companyId }: BillingTabProps) {
  const ctx = await requireCtx();
  const { items } = await listCompanyBilling(ctx, companyId);
  const rows = items.map(toBillingRowView);
  return (
    <Card
      title="Billing"
      subtitle="Occurrences for this company"
      actions={<ButtonLink href={"/money/billing?companyId=" + companyId + "&tab=all"} size="sm">Open billing</ButtonLink>}
      flush
    >
      {rows.length === 0 ? (
        <EmptyState title="No billing yet" description="Fee lines on this company's services make billing occurrences." />
      ) : (
        <DataTable columns={COLUMNS} rows={rows} rowKey={(row) => row.id} emptyText="No billing yet" />
      )}
    </Card>
  );
}

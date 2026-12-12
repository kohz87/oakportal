import { Card, DataTable, EmptyState, Pill, type DataColumn } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { dateText } from "@/lib/labels/date-text";
import { agreementStatusView } from "@/app/(staff)/money/agreements/_lib/agreement-status-view";
import { listAgreementFormOptions } from "@/server/agreements/list-agreement-form-options";
import { listCompanyAgreements, type CompanyAgreementRow } from "@/server/agreements/list-company-agreements";
import { NewAgreementButton } from "./NewAgreementButton";

export interface AgreementsCardProps {
  companyId: string;
  ctx: Ctx;
}

const COLUMNS: DataColumn<CompanyAgreementRow>[] = [
  { key: "title", label: "Engagement letter", render: (row) => <b>{row.title}</b> },
  {
    key: "status",
    label: "Status",
    render: (row) => {
      const view = agreementStatusView(row.status, row.activatedAt);
      return <Pill tone={view.tone}>{view.label}</Pill>;
    },
  },
  { key: "agreementDate", label: "Dated", width: "nowrap", render: (row) => dateText(row.agreementDate) },
  { key: "termMonths", label: "Term", width: "nowrap", render: (row) => row.termMonths + " months" },
  { key: "itemCount", label: "Services", numeric: true, width: "nowrap" },
];

// The company's service agreements, and a way to start a new one. Each row opens the agreement page.
export async function AgreementsCard({ companyId, ctx }: AgreementsCardProps) {
  let rows: CompanyAgreementRow[];
  try {
    rows = await listCompanyAgreements(ctx, companyId);
  } catch (err) {
    if (err instanceof PermissionError) {
      return (
        <section className="card">
          <EmptyState title="You cannot see these agreements" description={err.message} />
        </section>
      );
    }
    throw err;
  }
  const canCreate = await hasPermission(ctx, "billing", "create");
  const options = canCreate ? await listAgreementFormOptions(ctx, companyId) : null;
  return (
    <Card
      title="Service agreements"
      subtitle={rows.length + (rows.length === 1 ? " agreement" : " agreements")}
      actions={options ? <NewAgreementButton companyId={companyId} options={options} /> : null}
    >
      <DataTable
        columns={COLUMNS}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={(row) => "/money/agreements/" + row.id}
        emptyText="No service agreements yet"
        emptyHint="Start one from the button above."
      />
    </Card>
  );
}

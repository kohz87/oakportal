import { Card, DataTable, type DataColumn } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import { dateText } from "@/lib/labels/date-text";
import { formatMoneyCents } from "@/lib/time/format-money-cents";
import { listDirectorFees, type DirectorFeesRow } from "@/server/companies/list-director-fees";
import { centsToDollarsInput } from "../../_lib/cents-to-dollars-input";
import { DirectorFeesButton } from "./DirectorFeesButton";
import { RemoveDirectorFeesButton } from "./RemoveDirectorFeesButton";

export interface DirectorFeesCardProps {
  companyId: string;
  ctx: Ctx;
  /** Show Add, Edit and Remove (companies:update). */
  canEdit?: boolean;
}

// The directors' fees, one total per financial year, newest first. Documents that ask for directors' fees read the year they are about.
export async function DirectorFeesCard({ companyId, ctx, canEdit = false }: DirectorFeesCardProps) {
  const rows = await listDirectorFees(ctx, companyId);
  const columns: DataColumn<DirectorFeesRow>[] = [
    { key: "financialYearEnd", label: "Financial year ended", render: (row) => <b>{dateText(row.financialYearEnd)}</b> },
    { key: "amountCents", label: "Total fees", numeric: true, render: (row) => formatMoneyCents(Number(row.amountCents), row.currency) },
    ...(canEdit
      ? [
          {
            key: "id",
            label: "",
            sortable: false,
            render: (row: DirectorFeesRow) => (
              <div className="acts">
                <DirectorFeesButton
                  companyId={companyId}
                  feesId={row.id}
                  yearEnd={row.financialYearEnd}
                  amount={centsToDollarsInput(row.amountCents)}
                  currency={row.currency}
                  yearText={dateText(row.financialYearEnd)}
                />
                <RemoveDirectorFeesButton companyId={companyId} feesId={row.id} yearText={dateText(row.financialYearEnd)} />
              </div>
            ),
          } satisfies DataColumn<DirectorFeesRow>,
        ]
      : []),
  ];
  return (
    <Card
      id="directors-fees"
      title="Directors' fees"
      subtitle="One total for each financial year"
      actions={canEdit ? <DirectorFeesButton companyId={companyId} feesId="" yearEnd="" amount="" currency="SGD" yearText="" /> : undefined}
    >
      <DataTable columns={columns} keepKeys={["id"]} rows={rows} rowKey={(row) => row.id} emptyText="No directors' fees recorded" />
    </Card>
  );
}

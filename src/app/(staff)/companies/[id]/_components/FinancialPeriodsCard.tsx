import { Card, DataTable, Pill, type DataColumn } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import { dateText } from "@/lib/labels/date-text";
import { listFinancialPeriods, type FinancialPeriodRow } from "@/server/companies/list-financial-periods";
import { loadIfPermitted } from "../../_lib/load-if-permitted";
import { ConfirmPeriodRowButton } from "./ConfirmPeriodRowButton";
import { periodCheckText } from "./period-check-text";
import { periodSourceText } from "./period-source-text";
import { RemovePeriodButton } from "./RemovePeriodButton";
import { SetPeriodButton } from "./SetPeriodButton";

export interface FinancialPeriodsCardProps {
  companyId: string;
  ctx: Ctx;
}

// The company's financial periods (the filing periods deadlines follow): saved ones and the ones worked out from the
// year end, with a Confirm or Remove button each and a way to set a period by hand. Left out when the person cannot read companies.
export async function FinancialPeriodsCard({ companyId, ctx }: FinancialPeriodsCardProps) {
  const data = await loadIfPermitted(() => listFinancialPeriods(ctx, { companyId }));
  if (!data) return null;
  const columns: DataColumn<FinancialPeriodRow>[] = [
    { key: "start", label: "Period", render: (row) => <b>{dateText(row.start) + " – " + dateText(row.end)}</b> },
    {
      key: "source",
      label: "Source",
      render: (row) => {
        const check = periodCheckText(row);
        return (
          <>
            {periodSourceText(row)} {check ? <Pill tone="amber">{check}</Pill> : null}
          </>
        );
      },
    },
    {
      key: "id",
      label: "Action",
      render: (row) => (
        <div className="acts">
          {row.source === "DERIVED" || row.kept ? <ConfirmPeriodRowButton companyId={companyId} start={row.start} end={row.end} /> : null}
          {row.id ? <RemovePeriodButton companyId={companyId} periodId={row.id} /> : null}
        </div>
      ),
    },
  ];
  return (
    <Card
      id="financial-periods"
      title="Financial periods"
      subtitle={data.missingFinancialYearEnd ? "Set the financial year end on the Profile tab first" : "Deadlines follow these periods"}
      actions={<SetPeriodButton companyId={companyId} />}
    >
      <DataTable columns={columns} keepKeys={["id"]} rows={data.periods} rowKey={(row) => row.id ?? row.end} emptyText="No financial periods yet" />
    </Card>
  );
}

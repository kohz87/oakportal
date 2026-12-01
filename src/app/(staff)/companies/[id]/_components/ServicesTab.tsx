import { Card, DataTable, EmptyState, Pill, type DataColumn } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { dateText } from "@/lib/labels/date-text";
import { listCompanyFeeLines } from "@/server/billing/fee-lines/list-company-fee-lines";
import { listClientServices } from "@/server/client-services/list-client-services";
import { listDeadlines } from "@/server/deadlines/list-deadlines";
import { shortFilingLabel } from "../../../deadlines/_lib/short-filing-label";
import { cadenceLabel } from "./cadence-label";
import { FinancialPeriodsCard } from "./FinancialPeriodsCard";
import { loadIfPermitted } from "../../_lib/load-if-permitted";
import { serviceStatusView } from "../../../services/_lib/service-status";
import { AssignServiceDialog } from "../../../services/_components/AssignServiceDialog";
import { loadServiceVariantOptions } from "../../../_shared/load-service-variant-options";

export interface ServicesTabProps {
  companyId: string;
  companyName: string;
  ctx: Ctx;
}

type ServiceRow = Awaited<ReturnType<typeof listClientServices>>[number] & { cadence: string; next: string; billing: string };

const COLUMNS: DataColumn<ServiceRow>[] = [
  { key: "serviceName", label: "Service", render: (row) => <b>{row.serviceName}</b> },
  {
    key: "status",
    label: "Status",
    render: (row) => {
      const view = serviceStatusView(row.status);
      return <Pill tone={view.tone}>{view.label}</Pill>;
    },
  },
  { key: "cadence", label: "Cadence" },
  { key: "next", label: "Next deadline" },
  { key: "billing", label: "Billing" },
];

// The Services tab (mockup): service, status, cadence, next deadline and billing, with the whole row opening the
// service. Cadence and billing come from the service's fee lines, the next deadline from its earliest open deadline;
// a column the person has no permission for shows a dash. Billing reads Scheduled when the service has a fee line.
export async function ServicesTab({ companyId, companyName, ctx }: ServicesTabProps) {
  let services: Awaited<ReturnType<typeof listClientServices>>;
  try {
    services = await listClientServices(ctx, { companyId });
  } catch (err) {
    if (err instanceof PermissionError) {
      return (
        <section className="card">
          <EmptyState title="You cannot see these services" description={err.message} />
        </section>
      );
    }
    throw err;
  }
  const [variants, deadlines, fees] = await Promise.all([
    loadServiceVariantOptions(ctx),
    loadIfPermitted(() => listDeadlines(ctx, { companyId, status: ["OPEN"], limit: 100 })),
    loadIfPermitted(() => listCompanyFeeLines(ctx, companyId)),
  ]);
  const rows: ServiceRow[] = services.map((service) => {
    const next = deadlines?.rows.find((d) => d.serviceName === service.serviceName);
    const lines = fees?.find((f) => f.clientServiceId === service.id)?.lines ?? [];
    const first = lines[0];
    return {
      ...service,
      cadence: first ? cadenceLabel(first.billingFrequency) : "—",
      next: next
        ? shortFilingLabel(next.ruleCode ?? null, next.ruleName ?? null) + (next.timing === "OVERDUE" ? " overdue" : ", " + dateText(next.dueDay))
        : "—",
      billing: lines.length > 0 ? "Scheduled" : "No schedule",
    };
  });
  return (
    <>
    <Card
      title="Services"
      subtitle="Active services create deadlines and billing"
      actions={<AssignServiceDialog companies={null} variants={variants} fixedCompany={{ id: companyId, name: companyName }} size="sm" />}
    >
      <DataTable
        columns={COLUMNS}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={(row) => "/services?service=" + row.id}
        emptyText="No services"
      />
    </Card>
    <FinancialPeriodsCard companyId={companyId} ctx={ctx} />
    </>
  );
}

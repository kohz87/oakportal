import Link from "next/link";
import { Card, DataTable, EmptyState, Pill, type DataColumn } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { dateText } from "@/lib/labels/date-text";
import { listClientServices } from "@/server/client-services/list-client-services";
import { listDeadlines } from "@/server/deadlines/list-deadlines";
import { AgreementsCard } from "./AgreementsCard";
import { serviceStatusView } from "../../../services/_lib/service-status";

export interface ServicesTabProps {
  companyId: string;
  ctx: Ctx;
}

type ServiceRow = Awaited<ReturnType<typeof listClientServices>>[number];
type DeadlineRow = Awaited<ReturnType<typeof listDeadlines>>["rows"][number];

const SERVICE_COLUMNS: DataColumn<ServiceRow>[] = [
  {
    key: "serviceName",
    label: "Service",
    render: (row) => <Link href={"/services?service=" + row.id}>{row.serviceName}</Link>,
  },
  { key: "familyName", label: "Family", render: (row) => row.familyName },
  {
    key: "status",
    label: "Status",
    render: (row) => {
      const view = serviceStatusView(row.status);
      return <Pill tone={view.tone}>{view.label}</Pill>;
    },
  },
  { key: "startDate", label: "Started", render: (row) => dateText(row.startDate) },
];

const DEADLINE_COLUMNS: DataColumn<DeadlineRow>[] = [
  {
    key: "ruleName",
    label: "Deadline",
    render: (row) => <Link href={"/deadlines?deadline=" + row.id}>{row.ruleName ?? "Deadline"}</Link>,
  },
  { key: "serviceName", label: "Service", render: (row) => row.serviceName ?? "" },
  { key: "periodKey", label: "Period", render: (row) => row.periodKey ?? "" },
  { key: "dueDay", label: "Due", render: (row) => dateText(row.dueDay) },
];

// The company's services and its next open deadlines, each linking to the Work screens.
export async function ServicesTab({ companyId, ctx }: ServicesTabProps) {
  let services: ServiceRow[];
  let deadlines: DeadlineRow[];
  try {
    services = await listClientServices(ctx, { companyId });
    deadlines = (await listDeadlines(ctx, { companyId, status: ["OPEN"], limit: 5 })).rows;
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
  return (
    <>
      <Card title="Services" subtitle={services.length + (services.length === 1 ? " service" : " services")}>
        <DataTable
          columns={SERVICE_COLUMNS}
          rows={services}
          rowKey={(row) => row.id}
          emptyText="No services yet"
          emptyHint="Assign a service from the Services screen."
        />
      </Card>
      <AgreementsCard companyId={companyId} ctx={ctx} />
      <Card title="Next deadlines" subtitle="Open, earliest due first">
        <DataTable
          columns={DEADLINE_COLUMNS}
          rows={deadlines}
          rowKey={(row) => row.id}
          emptyText="No open deadlines"
          emptyHint="Deadlines appear once a service with rules is active."
        />
      </Card>
    </>
  );
}

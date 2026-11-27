import Link from "next/link";
import { DataTable, Pill, type DataColumn } from "@/components/ui";
import type { NextBilling } from "@/server/client-services/pick-next-billing";
import { serviceStatusView } from "../_lib/service-status";
import { servicesHref } from "../_lib/services-href";
import type { ServicesSearch } from "../_lib/services-search";
import { RosterBillingCell } from "./RosterBillingCell";
import { RosterWarningsCell } from "./RosterWarningsCell";

export type RosterCellView = { id: string; serviceName: string; status: string } | null;

export type RosterTableRow = { id: string; company: string; [familyId: string]: unknown };

export interface ServicesRosterProps {
  families: { id: string; name: string }[];
  rows: RosterTableRow[];
  search: ServicesSearch;
  /** False when the person cannot read billing: the Billing column is left out. */
  showBilling: boolean;
}

// Clients down, service families across, then Warnings (no billing rule, no owner, overdue deadlines) and Billing (next
// open billing date and status). A filled cell opens the service drawer; a client name opens the client.
export function ServicesRoster({ families, rows, search, showBilling }: ServicesRosterProps) {
  const columns: DataColumn<RosterTableRow>[] = [
    { key: "company", label: "Client", render: (row) => <Link href={"/companies/" + row.id}>{row.company}</Link> },
    ...families.map((family): DataColumn<RosterTableRow> => ({
      key: family.id,
      label: family.name,
      render: (row) => {
        const cell = row[family.id] as RosterCellView;
        if (!cell) return <span className="mut">Not engaged</span>;
        const view = serviceStatusView(cell.status);
        return (
          <span className="stack">
            <Link href={servicesHref(search, { service: cell.id })} scroll={false}>{cell.serviceName}</Link>
            <span>
              <Pill tone={view.tone}>{view.label}</Pill>
            </span>
          </span>
        );
      },
    })),
    { key: "warnings", label: "Warnings", render: (row) => <RosterWarningsCell warnings={(row.warnings as string[] | undefined) ?? []} /> },
    ...(showBilling
      ? [{ key: "billing", label: "Billing", width: "nowrap" as const, render: (row: RosterTableRow) => <RosterBillingCell billing={(row.billing as NextBilling | null | undefined) ?? null} /> }]
      : []),
  ];
  return (
    <section className="card">
      <DataTable columns={columns} rows={rows} rowKey={(row) => row.id} emptyText="No clients yet" emptyHint="Clients appear here once they are added." />
    </section>
  );
}

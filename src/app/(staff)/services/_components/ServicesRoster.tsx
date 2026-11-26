import Link from "next/link";
import { DataTable, Pill, type DataColumn } from "@/components/ui";
import { serviceStatusView } from "../_lib/service-status";
import { servicesHref } from "../_lib/services-href";
import type { ServicesSearch } from "../_lib/services-search";

export type RosterCellView = { id: string; serviceName: string; status: string } | null;

export type RosterTableRow = { id: string; company: string; [familyId: string]: unknown };

export interface ServicesRosterProps {
  families: { id: string; name: string }[];
  rows: RosterTableRow[];
  search: ServicesSearch;
}

// Clients down, service families across. A filled cell opens the service drawer; a client name opens the client.
export function ServicesRoster({ families, rows, search }: ServicesRosterProps) {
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
  ];
  return (
    <section className="card">
      <DataTable columns={columns} rows={rows} rowKey={(row) => row.id} emptyText="No clients yet" emptyHint="Clients appear here once they are added." />
    </section>
  );
}

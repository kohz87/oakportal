"use client";

import { useState, type ReactNode } from "react";
import { ColumnsChooser, TableToolbar, DataTable, describeEmpty, EditRowLink, EmptyClear, Pill, type DataColumn, type DataTableSort } from "@/components/ui";
import type { ColumnOption } from "@/components/ui/resolve-visible-columns";
import { resolveVisibleColumns } from "@/components/ui/resolve-visible-columns";
import { serviceStatusView } from "../_lib/service-status";
import type { ServiceTableRow } from "../_lib/to-service-table-row";
import { ServicesArchivedMenu } from "./ServicesArchivedMenu";
import { RosterBillingCell } from "./RosterBillingCell";
import { RosterWarningsCell } from "./RosterWarningsCell";

const OPTIONS: ColumnOption[] = [
  { key: "company", label: "Company", required: true },
  { key: "family", label: "Family" },
  { key: "service", label: "Service" },
  { key: "status", label: "Status", required: true },
  { key: "cadence", label: "Cadence" },
  { key: "next", label: "Next deadline" },
  { key: "start", label: "Start" },
  { key: "warnings", label: "Warnings" },
  { key: "billing", label: "Billing" },
];

// Service and Start are optional; the rest show by default (the mockup's "Columns 7/9").
const DEFAULT_KEYS = ["company", "family", "status", "cadence", "next", "warnings", "billing"];

const COLUMNS: DataColumn<ServiceTableRow>[] = [
  { key: "company", label: "Company", render: (row) => <b>{row.company}</b> },
  { key: "family", label: "Family" },
  { key: "service", label: "Service" },
  {
    key: "status",
    label: "Status",
    render: (row) => {
      const view = serviceStatusView(row.status);
      return <Pill tone={view.tone}>{view.label}</Pill>;
    },
  },
  { key: "cadence", label: "Cadence" },
  { key: "next", label: "Next deadline", width: "nowrap", render: (row) => (row.nextHint ? <span title={row.nextHint}>{row.next} <span className="mut">(client)</span></span> : row.next) },
  { key: "start", label: "Start", width: "nowrap" },
  { key: "warnings", label: "Warnings", sortable: false, render: (row) => <RosterWarningsCell warnings={row.warnings} ownerHref={row.ownerHref} /> },
  { key: "billing", label: "Billing", width: "nowrap", sortable: false, render: (row) => <RosterBillingCell schedule={row.billingSchedule} ended={row.status === "ENDED"} /> },
];

// Relative column widths: they keep their place when a search leaves no rows.
const COLUMN_WIDTHS = { company: 21, family: 16, service: 18, status: "6.5rem", cadence: "6rem", next: 12, start: "6.75rem", warnings: "10rem", billing: "8.5rem" };

export interface ServicesTableProps {
  rows: ServiceTableRow[];
  /** The search box, left of the tools row inside the card. */
  search: ReactNode;
  /** False when the person cannot read billing: the Billing column is left out. */
  showBilling: boolean;
  /** True while the Archived view is showing, and the link that toggles it. */
  archived: boolean;
  archivedHref: string;
  /** The search text and the filters that are on, so an empty result names them, with the link that clears them. */
  searchText: string;
  filterLabels: string[];
  clearHref: string;
  /** The person may set the client's owner: a "No owner" warning then links to where that is done. */
  canAssignOwner?: boolean;
  /** The order of the table (the page sorts the rows) and the link its headers sort from. */
  sort?: DataTableSort;
}

// One row per client service (mockup table("services")): the row opens the client, Edit opens the service drawer.
export function ServicesTable({ rows, search, showBilling, archived, archivedHref, searchText, filterLabels, clearHref, sort, canAssignOwner = false }: ServicesTableProps) {
  const options = showBilling ? OPTIONS : OPTIONS.filter((option) => option.key !== "billing");
  const [chosen, setChosen] = useState<string[]>(DEFAULT_KEYS);
  const shown = resolveVisibleColumns(options, chosen);
  const columns = COLUMNS.filter((column) => shown.includes(column.key));
  const empty = describeEmpty({
    noun: "services",
    search: searchText,
    filters: filterLabels,
    // Archived is a view picked from the menu, not a filter, so it has its own empty words.
    firstRun: archived
      ? { title: "No archived services", hint: "Archived services appear here." }
      : { title: "No services to show", hint: "Add a service for a client (the service catalogue in Setup lists what you can add)." },
  });
  return (
    <>
      <TableToolbar
        search={search}
        more={<ServicesArchivedMenu archived={archived} href={archivedHref} />}
        columns={<ColumnsChooser tableId="services" columns={options} value={chosen} onChange={setChosen} />}
      />
      <DataTable
        columns={columns}
        columnWidths={COLUMN_WIDTHS}
        keepKeys={["status"]}
        hideFirst={["billing", "start", "family", "cadence", "warnings"]}
        sort={sort}
        rows={canAssignOwner && !archived ? rows.map((row) => ({ ...row, ownerHref: row.assignOwnerHref })) : rows}
        rowKey={(row) => row.id}
        rowHref={(row) => row.companyHref}
        rowActions={(row) => <EditRowLink href={row.editHref} label={"Edit " + row.service} />}
        emptyText={empty.title}
        emptyHint={empty.hint}
        emptyAction={<EmptyClear empty={empty} href={clearHref} />}
      />
    </>
  );
}

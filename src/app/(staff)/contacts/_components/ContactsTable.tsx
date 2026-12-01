"use client";

import type { ReactNode } from "react";
import { ColumnsChooser, TableToolbar, DataTable, describeEmpty, EditRowLink, EmptyClear, Pill, useColumnVisibility, type DataColumn } from "@/components/ui";

export interface ContactListRow {
  id: string;
  fullName: string;
  contactType: string;
  /** "NRIC S••••421D": the ID type and the masked number. */
  idNumber: string | null;
  nationality: string | null;
  email: string | null;
  phone: string | null;
  companies: string[];
}

const columns: DataColumn<ContactListRow>[] = [
  { key: "fullName", label: "Name", render: (row) => <b>{row.fullName}</b> },
  {
    key: "contactType",
    label: "Type",
    render: (row) => (
      <Pill tone={row.contactType === "CORPORATE" ? "blue" : "grey"}>{row.contactType === "CORPORATE" ? "Corporate" : "Individual"}</Pill>
    ),
  },
  { key: "idNumber", label: "ID number" },
  { key: "nationality", label: "Nationality" },
  { key: "email", label: "Email" },
  { key: "phone", label: "Phone" },
  {
    key: "companies",
    label: "Companies",
    render: (row) => (row.companies.length > 0 ? row.companies.join(", ") : "—"),
  },
];

// Relative column widths: they keep their place when a search leaves no rows.
const COLUMN_WIDTHS = { fullName: 18, contactType: "7.75rem", idNumber: 13, nationality: 12, email: 16, phone: 11, companies: 12 };

const TABLE_ID = "contacts-v2";
const OPTIONS = columns.map((column) => ({ key: column.key, label: column.label, required: column.key === "fullName" }));
const DEFAULT_KEYS = ["fullName", "contactType", "idNumber", "nationality", "companies"];

export interface ContactsTableProps {
  rows: readonly ContactListRow[];
  /** The search box, left of the tools row. */
  search: ReactNode;
  /** The type filter chips, beside the search box. */
  typeFilter: ReactNode;
  /** The search text and the filters that are on, so an empty result names them. */
  searchText: string;
  filterLabels: string[];
}

// Contacts list (mockup): search left, Columns right (5 of 7; Email and Phone start hidden), the whole row opens the
// contact and Edit sits at the end. The Individual/Corporate filter is a row of chips beside the search box.
export function ContactsTable({ rows, search, typeFilter, searchText, filterLabels }: ContactsTableProps) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  const empty = describeEmpty({
    noun: "contacts",
    search: searchText,
    filters: filterLabels,
    firstRun: { title: "No contacts to show", hint: "Add a contact to start. If you already have contacts, change the company selector." },
  });
  return (
    <>
      <TableToolbar
        search={search}
        filters={typeFilter}
        columns={<ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />}
      />
      <DataTable
        columns={columns}
        visibleKeys={visible}
        columnWidths={COLUMN_WIDTHS}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={(row) => "/contacts/" + row.id}
        rowActions={(row) => <EditRowLink href={"/contacts/" + row.id + "/edit"} label={"Edit " + row.fullName} />}
        emptyText={empty.title}
        emptyHint={empty.hint}
        emptyAction={<EmptyClear empty={empty} href="/contacts" />}
      />
    </>
  );
}

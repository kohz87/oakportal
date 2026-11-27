"use client";

import type { ReactNode } from "react";
import { ColumnsChooser, DataTable, EditRowLink, Pill, useColumnVisibility, type DataColumn } from "@/components/ui";
import { CompanyMoreMenu } from "../../companies/_components/CompanyMoreMenu";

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
  /** The type filter, inside the Views menu. */
  typeFilter: ReactNode;
  typeActive: boolean;
}

// Contacts list (mockup): search left, Columns right (5 of 7; Email and Phone start hidden), the whole row opens the
// contact and Edit sits at the end. The Individual/Corporate filter is in the Views menu.
export function ContactsTable({ rows, search, typeFilter, typeActive }: ContactsTableProps) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  return (
    <>
      <div className="tools">
        <>{search}</>
        <div className="co-tools-r">
          <CompanyMoreMenu selecting={false} onSelecting={() => undefined} canSelect={false} activeCount={typeActive ? 1 : 0}>
            {typeFilter}
          </CompanyMoreMenu>
          <ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />
        </div>
      </div>
      <DataTable
        columns={columns}
        visibleKeys={visible}
        columnWidths={COLUMN_WIDTHS}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={(row) => "/contacts/" + row.id}
        rowActions={(row) => <EditRowLink href={"/contacts/" + row.id + "/edit"} label={"Edit " + row.fullName} />}
        emptyText="No contacts to show"
        emptyHint="Add a contact to start. If you already have contacts, change the filters or the company selector."
      />
    </>
  );
}

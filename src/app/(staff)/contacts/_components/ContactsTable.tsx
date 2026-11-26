"use client";

import { DataTable, EditRowLink, Pill, type DataColumn } from "@/components/ui";
import { ColumnsChooser } from "@/components/ui/ColumnsChooser";
import { useColumnVisibility } from "@/components/ui/use-column-visibility";

export interface ContactListRow {
  id: string;
  fullName: string;
  contactType: string;
  idNumberMasked: string | null;
  nationality: string | null;
  companies: string[];
}

const columns: DataColumn<ContactListRow>[] = [
  { key: "fullName", label: "Name", render: (row) => <b>{row.fullName}</b> },
  {
    key: "contactType",
    label: "Type",
    render: (row) => (
      <Pill tone={row.contactType === "CORPORATE" ? "blue" : "grey"}>
        {row.contactType === "CORPORATE" ? "Corporate" : "Individual"}
      </Pill>
    ),
  },
  { key: "idNumberMasked", label: "ID number" },
  { key: "nationality", label: "Nationality" },
  {
    key: "companies",
    label: "Companies",
    render: (row) => (row.companies.length > 0 ? row.companies.join(", ") : "—"),
  },
];

const TABLE_ID = "contacts";
const OPTIONS = columns.map((column) => ({ key: column.key, label: column.label, required: column.key === "fullName" }));

// Contacts list with a Columns chooser (remembered in this browser) and an Edit button on each row.
export function ContactsTable({ rows }: { rows: readonly ContactListRow[] }) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS);
  return (
    <>
      <div className="acts table-tools">
        <ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />
      </div>
      <DataTable
        columns={columns}
        visibleKeys={visible}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={(row) => "/contacts/" + row.id}
        rowActions={(row) => <EditRowLink href={"/contacts/" + row.id + "/edit"} label={"Edit " + row.fullName} />}
        emptyText="No contacts match"
        emptyHint="Try another search or clear the type filter."
      />
    </>
  );
}

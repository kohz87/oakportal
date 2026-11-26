import { DataTable, type DataColumn, StatusPill } from "@/components/ui";
import { formatDate } from "@/lib/time/format-date";

export interface GeneratedRow {
  id: string;
  title: string;
  status: string;
  companyName: string;
  templateName: string;
  createdByName: string;
  updatedAt: Date;
}

const COLUMNS: DataColumn<GeneratedRow>[] = [
  { key: "title", label: "Document", width: "grow", render: (row) => <b>{row.title}</b> },
  { key: "companyName", label: "Company", width: "nowrap" },
  { key: "status", label: "Status", width: "nowrap", render: (row) => <StatusPill status={row.status} /> },
  { key: "createdByName", label: "Created by", width: "nowrap" },
  { key: "updatedAt", label: "Updated", width: "nowrap", render: (row) => formatDate(row.updatedAt) },
];

// The generated documents table. Each row opens the document; the list uses the page scroll.
export function GeneratedTable({ rows }: { rows: GeneratedRow[] }) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={rows}
      rowKey={(row) => row.id}
      rowHref={(row) => "/documents/generated/" + row.id}
      emptyText="No generated documents yet"
      emptyHint="Generate documents from a template to see them here."
    />
  );
}


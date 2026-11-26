import { DataTable, Pill, type DataColumn } from "@/components/ui";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import type { AuditRowView } from "../_lib/to-audit-row-view";

const COLUMNS: readonly DataColumn<AuditRowView>[] = [
  { key: "time", label: "Time", width: "nowrap" },
  {
    key: "action",
    label: "Action",
    render: (row) => (
      <span title={row.action}>
        <Pill tone={row.tone} className="pill-wrap">
          {humanizeEnum(row.action)}
        </Pill>
      </span>
    ),
  },
  { key: "summary", label: "Description", width: "grow" },
  { key: "actor", label: "User" },
  {
    key: "source",
    label: "Source",
    render: (row) => (row.viaMcp ? <Pill tone="violet">via MCP</Pill> : row.source),
  },
];

export interface AuditTableProps {
  rows: readonly AuditRowView[];
}

// The audit list. The time cell opens the detail drawer for the entry.
export function AuditTable({ rows }: AuditTableProps) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={rows}
      rowKey={(row) => row.id}
      rowHref={(row) => row.href}
      emptyText="No audit entries match these filters"
      emptyHint="Clear the filters to see every change."
    />
  );
}

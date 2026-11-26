import { DataTable, Pill, type DataColumn } from "@/components/ui";
import type { AuditRowInput } from "./audit-row-input";
import { toAuditRowView, type AuditRowView } from "./to-audit-row-view";

export interface AuditRowsTableProps {
  rows: readonly AuditRowInput[];
  emptyText?: string;
}

// Audit entries as a table: when, the action, what happened, who, and the channel.
export function AuditRowsTable({ rows, emptyText }: AuditRowsTableProps) {
  const views = rows.map(toAuditRowView);
  const columns: DataColumn<AuditRowView>[] = [
    { key: "when", label: "When" },
    {
      key: "actionLabel",
      label: "Action",
      render: (row) => <Pill tone={row.tone}>{row.actionLabel}</Pill>,
    },
    { key: "what", label: "What happened", render: (row) => <b>{row.what}</b> },
    { key: "who", label: "Who" },
    { key: "through", label: "Through" },
  ];
  return <DataTable columns={columns} rows={views} rowKey={(row) => row.id} emptyText={emptyText ?? "Nothing here"} />;
}

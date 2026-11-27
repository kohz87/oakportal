"use client";

import { ColumnsChooser, DataTable, Pill, useColumnVisibility, type DataColumn } from "@/components/ui";
import type { AuditRowInput } from "./audit-row-input";
import { AuditThrough } from "./AuditThrough";
import { toAuditRowView, type AuditRowView } from "./to-audit-row-view";

export interface AuditRowsTableProps {
  rows: readonly AuditRowInput[];
  emptyText?: string;
  emptyHint?: string;
  /** Chips or other filters, left of the Columns chooser. */
  filters?: React.ReactNode;
}

const COLUMNS: DataColumn<AuditRowView>[] = [
  { key: "when", label: "When" },
  { key: "actionLabel", label: "Action", render: (row) => <Pill tone={row.tone}>{row.actionLabel}</Pill> },
  { key: "what", label: "What happened", render: (row) => <b>{row.what}</b> },
  { key: "who", label: "Who" },
  { key: "channel", label: "Through", render: (row) => <AuditThrough channel={row.channel} kind={row.kind} /> },
];

const TABLE_ID = "company-audit";
const OPTIONS = COLUMNS.map((column) => ({ key: column.key, label: column.label, required: column.key === "what" }));

// Audit entries as a table (mockup): when, the action word, what happened, who and how, with the Columns chooser.
export function AuditRowsTable({ rows, emptyText, emptyHint, filters }: AuditRowsTableProps) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS);
  const views = rows.map((row) => toAuditRowView(row, true));
  return (
    <>
      <div className="tools">
        {filters ?? <span />}
        <div className="co-tools-r">
          <ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />
        </div>
      </div>
      <DataTable columns={COLUMNS} visibleKeys={visible} rows={views} rowKey={(row) => row.id} emptyText={emptyText ?? "Nothing here"} emptyHint={emptyHint} />
    </>
  );
}

"use client";

import { ColumnsChooser, DataTable, Pill, useColumnVisibility, type DataColumn, type DataTableSort } from "@/components/ui";
import type { AuditRowInput } from "./audit-row-input";
import { AuditThrough } from "./AuditThrough";
import { KindFilterChips } from "./KindFilterChips";
import { toAuditRowView, type AuditRowView } from "./to-audit-row-view";

export interface AuditRowsTableProps {
  rows: readonly AuditRowInput[];
  emptyText?: string;
  emptyHint?: string;
  /** The ?kind= that is on; draws the kind chips on their own row above the Columns chooser. */
  kind?: string;
  /** The column order, sorted by the server across all pages. */
  sort?: DataTableSort;
}

const COLUMNS: DataColumn<AuditRowView>[] = [
  { key: "when", label: "When", width: "nowrap" },
  { key: "actionLabel", label: "Action", render: (row) => <Pill tone={row.tone}>{row.actionLabel}</Pill> },
  { key: "what", label: "What happened", render: (row) => <b>{row.what}</b> },
  { key: "who", label: "Who", width: "nowrap" },
  { key: "channel", label: "Through", render: (row) => <AuditThrough channel={row.channel} kind={row.kind} /> },
];

const TABLE_ID = "company-audit";
const OPTIONS = COLUMNS.map((column) => ({ key: column.key, label: column.label, required: column.key === "what" }));

// Audit entries as a table (mockup): when, the action word, what happened, who and how, with the Columns chooser on a row of its own under the chips.
export function AuditRowsTable({ rows, emptyText, emptyHint, kind, sort }: AuditRowsTableProps) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS);
  const views = rows.map((row) => toAuditRowView(row, true));
  return (
    <>
      {/* Drawn here: a server-made element passed in as a child raises React's missing "key" warning. */}
      {kind ? <KindFilterChips kind={kind} /> : null}
      <div className="tools">
        <div className="co-tools-r">
          <ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />
        </div>
      </div>
      <DataTable tableId={TABLE_ID} sort={sort} columns={COLUMNS} visibleKeys={visible} rows={views} rowKey={(row) => row.id} emptyText={emptyText ?? "Nothing here"} emptyHint={emptyHint} />
    </>
  );
}

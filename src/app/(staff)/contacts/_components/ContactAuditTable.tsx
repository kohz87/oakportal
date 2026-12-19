"use client";

import { ColumnsChooser, DataTable, Pill, useColumnVisibility, useTableSort, type DataColumn } from "@/components/ui";
import { NO_HISTORY_TEXT } from "@/lib/labels/no-history-text";
import { auditActionTone } from "@/lib/labels/audit-action-tone";
import { auditActionWord } from "@/lib/labels/audit-action-word";
import { AuditThrough } from "../../companies/[id]/_components/AuditThrough";

export interface AuditRowView {
  id: string;
  when: string;
  /** The time as a number, so When sorts by time and not by the words shown. */
  atMs: number;
  action: string;
  summary: string;
  actor: string;
  channel: string;
}

const columns: DataColumn<AuditRowView>[] = [
  { key: "when", label: "When", width: "nowrap" },
  { key: "action", label: "Action", render: (row) => <Pill tone={auditActionTone(row.action)}>{auditActionWord(row.action)}</Pill> },
  { key: "summary", label: "What happened", render: (row) => <b className="wrap-any">{row.summary}</b> },
  { key: "actor", label: "Who", width: "nowrap" },
  { key: "channel", label: "Through", render: (row) => <AuditThrough channel={row.channel} /> },
];

const TABLE_ID = "contact-audit";
const SORT_KEYS = ["when", "action", "summary", "actor", "channel"];
const OPTIONS = columns.map((column) => ({ key: column.key, label: column.label, required: column.key === "summary" }));

// The contact's audit history (mockup): when, the action word, what happened, who and how, with the Columns chooser.
export function ContactAuditTable({ rows }: { rows: readonly AuditRowView[] }) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS);
  const { rows: sorted, sort } = useTableSort(rows, SORT_KEYS, (row, key) => (key === "when" ? row.atMs : key === "action" ? auditActionWord(row.action) : (row as unknown as Record<string, unknown>)[key]));
  return (
    <>
      <div className="tools">
        <span />
        <div className="co-tools-r">
          <ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />
        </div>
      </div>
      <DataTable
        tableId={TABLE_ID}
        columns={columns}
        visibleKeys={visible}
        rows={sorted}
        sort={sort}
        rowKey={(row) => row.id}
        emptyText="No history recorded"
        emptyHint={NO_HISTORY_TEXT}
      />
    </>
  );
}

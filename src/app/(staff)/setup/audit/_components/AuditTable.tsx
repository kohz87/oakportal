"use client";

import type { ReactNode } from "react";
import { DataTable, EmptyClear, Pill, useColumnVisibility, type DataColumn, type DataTableSort, type EmptyDescription } from "@/components/ui";
import { shownCode } from "@/lib/labels/shown-code";
import { TableTools } from "../../_components/TableTools";
import { AUDIT_COLUMN_OPTIONS, AUDIT_TABLE_ID } from "../_lib/audit-columns";
import { auditActionLabel } from "../_lib/audit-action-label";
import type { AuditRowView } from "../_lib/to-audit-row-view";

const COLUMNS: readonly DataColumn<AuditRowView>[] = [
  { key: "time", label: "Time", width: "nowrap", render: (row) => <span className="audit-t">{row.time}</span> },
  {
    key: "action",
    label: "Action",
    width: "nowrap",
    render: (row) => (
      <span title={shownCode(row.action)}>
        <Pill tone={row.tone}>{auditActionLabel(row.action)}</Pill>
      </span>
    ),
  },
  { key: "summary", label: "Description", render: (row) => <span className="audit-summary">{row.summary}</span>, title: (row) => row.summary },
  { key: "actor", label: "User", width: "nowrap" },
  {
    key: "source",
    label: "Source",
    width: "nowrap",
    render: (row) => (row.viaMcp ? <Pill tone="violet">{row.source}</Pill> : row.source),
  },
];

export interface AuditTableProps {
  rows: readonly AuditRowView[];
  /** The source chips and the Filters button, at the left of the toolbar. */
  toolbarLeft: ReactNode;
  /** The column order, sorted by the server across all pages. */
  sort: DataTableSort;
  /** The words for an empty list, naming any active filters. */
  empty: EmptyDescription;
  /** Where the button under an empty list goes. */
  emptyHref: string;
}

// The audit list with the mockup's toolbar (chips left, Columns right). A row opens the detail drawer.
export function AuditTable({ rows, toolbarLeft, sort, empty, emptyHref }: AuditTableProps) {
  const [visible, setVisible] = useColumnVisibility(AUDIT_TABLE_ID, AUDIT_COLUMN_OPTIONS);
  return (
    <div className="stack">
      <TableTools left={toolbarLeft} tableId={AUDIT_TABLE_ID} columns={AUDIT_COLUMN_OPTIONS} value={visible} onChange={setVisible} />
      <DataTable
        tableId={AUDIT_TABLE_ID}
        columns={COLUMNS}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={(row) => row.href}
        sort={sort}
        visibleKeys={visible}
        emptyText={empty.title}
        emptyHint={empty.hint}
        emptyAction={<EmptyClear empty={empty} href={emptyHref} />}
      />
    </div>
  );
}

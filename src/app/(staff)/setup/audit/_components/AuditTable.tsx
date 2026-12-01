"use client";

import type { ReactNode } from "react";
import { DataTable, Pill, useColumnVisibility, type DataColumn, type DataTableSort } from "@/components/ui";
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
      <span title={row.action}>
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
    render: (row) => (row.viaMcp ? <Pill tone="violet">via MCP</Pill> : row.source),
  },
];

export interface AuditTableProps {
  rows: readonly AuditRowView[];
  /** The source chips and the Filters button, at the left of the toolbar. */
  toolbarLeft: ReactNode;
  /** The column order, sorted by the server across all pages. */
  sort: DataTableSort;
}

// The audit list with the mockup's toolbar (chips left, Columns right). A row opens the detail drawer.
export function AuditTable({ rows, toolbarLeft, sort }: AuditTableProps) {
  const [visible, setVisible] = useColumnVisibility(AUDIT_TABLE_ID, AUDIT_COLUMN_OPTIONS);
  return (
    <div className="stack">
      <TableTools left={toolbarLeft} tableId={AUDIT_TABLE_ID} columns={AUDIT_COLUMN_OPTIONS} value={visible} onChange={setVisible} />
      <DataTable
        columns={COLUMNS}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={(row) => row.href}
        sort={sort}
        visibleKeys={visible}
        emptyText="No audit entries match these filters"
        emptyHint="Clear the filters to see every change."
      />
    </div>
  );
}

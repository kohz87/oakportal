"use client";

import { shortCompanyName } from "@/lib/labels/short-company-name";
import type { ReactNode } from "react";
import { ColumnsChooser, DataTable, type DataColumn, StatusPill, useColumnVisibility } from "@/components/ui";
import { formatRelativeDate } from "@/lib/time/format";

export interface GeneratedRow {
  id: string;
  title: string;
  status: string;
  companyName: string;
  templateName: string;
  createdByName: string;
  finalizedAt: Date | null;
  updatedAt: Date;
}

const COLUMNS: DataColumn<GeneratedRow>[] = [
  { key: "title", label: "Document", width: "grow", render: (row) => <b>{row.title}</b> },
  { key: "companyName", label: "Company", width: "nowrap", render: (row) => shortCompanyName(row.companyName) },
  { key: "status", label: "Status", width: "nowrap", render: (row) => <StatusPill status={row.status} /> },
  { key: "createdByName", label: "Created by", width: "nowrap" },
  { key: "updatedAt", label: "Updated", width: "nowrap", render: (row) => formatRelativeDate(row.updatedAt) },
  { key: "templateName", label: "Template", width: "nowrap", render: (row) => row.templateName || "—" },
  { key: "finalizedAt", label: "Signed on", width: "nowrap", render: (row) => (row.finalizedAt ? formatRelativeDate(row.finalizedAt) : "—") },
];

const TABLE_ID = "generated";
const OPTIONS = COLUMNS.map((column) => ({ key: column.key, label: column.label, required: column.key === "title" }));
const DEFAULT_KEYS = ["title", "companyName", "status", "createdByName", "updatedAt"];

export interface GeneratedTableProps {
  rows: GeneratedRow[];
  /** The search, shown on the left of the same row as the Columns button. */
  toolbar: ReactNode;
  statusFilter: string;
}

// The generated documents table. Each row opens the document; the Columns button chooses which columns show.
export function GeneratedTable({ rows, toolbar, statusFilter }: GeneratedTableProps) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  return (
    <>
      <div className="tools">
        {toolbar}
        <ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />
      </div>
      <DataTable
        columns={COLUMNS}
        visibleKeys={visible}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={(row) => "/documents/generated/" + row.id}
        emptyText={statusFilter === "all" ? "No generated documents yet" : "No documents with this status"}
        emptyHint={statusFilter === "all" ? "Generate documents from a template to see them here." : "Change the filter to see more."}
      />
    </>
  );
}

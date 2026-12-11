"use client";

import { shortCompanyName } from "@/lib/labels/short-company-name";
import type { ReactNode } from "react";
import { ColumnsChooser, DataTable, describeEmpty, EmptyClear, type DataColumn, StatusPill, useColumnVisibility, useTableSort } from "@/components/ui";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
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

// Every column sorts. The list is loaded whole (the newest 200), so the table sorts it here; status sorts by the word shown.
const SORT_KEYS = ["title", "companyName", "status", "createdByName", "updatedAt", "templateName", "finalizedAt"];

const TABLE_ID = "generated";
const OPTIONS = COLUMNS.map((column) => ({ key: column.key, label: column.label, required: column.key === "title" }));
const DEFAULT_KEYS = ["title", "companyName", "status", "createdByName", "updatedAt"];

export interface GeneratedTableProps {
  rows: GeneratedRow[];
  /** The search, shown on the left of the same row as the Columns button. */
  toolbar: ReactNode;
  statusFilter: string;
  /** The search text, so an empty result names it. */
  searchText: string;
  /** The company the list is limited to, so an empty result names it. */
  companyLabel?: string | null;
  /** Where the empty result's Clear button leads; by default the plain list. */
  clearHref?: string;
}

// The generated documents table. Each row opens the document; the Columns button chooses which columns show.
export function GeneratedTable({ rows, toolbar, statusFilter, searchText, companyLabel, clearHref = "/documents/generated" }: GeneratedTableProps) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  const { rows: sorted, sort } = useTableSort(rows, SORT_KEYS, (row, key) => (key === "status" ? humanizeEnum(row.status) : (row as unknown as Record<string, unknown>)[key]));
  const empty = describeEmpty({
    noun: "documents",
    search: searchText,
    filters: [...(companyLabel ? [companyLabel] : []), ...(statusFilter === "all" ? [] : ["Status: " + humanizeEnum(statusFilter)])],
    firstRun: { title: "No generated documents yet", hint: "Generate documents from a template to see them here." },
  });
  return (
    <>
      <div className="tools">
        {toolbar}
        <ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />
      </div>
      <DataTable
        columns={COLUMNS}
        visibleKeys={visible}
        rows={sorted}
        sort={sort}
        rowKey={(row) => row.id}
        rowHref={(row) => "/documents/generated/" + row.id}
        emptyText={empty.title}
        emptyHint={empty.hint}
        emptyAction={<EmptyClear empty={empty} href={clearHref} />}
      />
    </>
  );
}

"use client";

import type { ReactNode } from "react";
import { ColumnsChooser, DataTable, StatusPill, useColumnVisibility, useTableSort, type DataColumn } from "@/components/ui";
import { formatAcraDate } from "../_lib/format-acra-date";

export interface AcraRow {
  uen: string;
  entityName: string;
  entityType: string | null;
  entityStatus: string;
  registrationIncorporateDate: string | null;
  primarySsic: string;
  /** The row click: the client's page, or the Add as prospect dialog (/acra?add=<UEN>). */
  href: string;
}

const COLUMNS: readonly DataColumn<AcraRow>[] = [
  { key: "uen", label: "UEN" },
  { key: "entityName", label: "Entity name", render: (row) => <b>{row.entityName}</b> },
  { key: "entityType", label: "Type" },
  { key: "entityStatus", label: "Status", render: (row) => <StatusPill status={/^live/i.test(row.entityStatus) ? "Live" : "Archived"} /> },
  { key: "registrationIncorporateDate", label: "Incorporated", render: (row) => formatAcraDate(row.registrationIncorporateDate) || "—" },
  { key: "primarySsic", label: "Primary SSIC" },
];

// Fixed column widths, so the columns stay put whatever a search returns.
const COLUMN_WIDTHS = { uen: "7.5rem", entityName: 30, entityType: 14, entityStatus: "7rem", registrationIncorporateDate: "7rem", primarySsic: 20 };

const TABLE_ID = "acra-v1";
const SORT_KEYS = ["uen", "entityName", "entityType", "entityStatus", "registrationIncorporateDate", "primarySsic"];
const OPTIONS = COLUMNS.map((column) => ({ key: column.key, label: column.label, required: column.key === "entityName" }));
const DEFAULT_KEYS = ["uen", "entityName", "entityType", "entityStatus", "registrationIncorporateDate"];

export interface AcraTableProps {
  rows: AcraRow[];
  /** The search box, left of the tools row. */
  search: ReactNode;
  emptyText: string;
  emptyHint?: string;
}

// The ACRA entity table (mockup): search left, Columns right (Primary SSIC starts hidden). A row click opens the row's
// action: the client for an entity that is one, otherwise the Add as prospect dialog.
export function AcraTable({ rows, search, emptyText, emptyHint }: AcraTableProps) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  const { rows: sorted, sort } = useTableSort(rows, SORT_KEYS, (row, key) => (key === "entityStatus" ? (/^live/i.test(row.entityStatus) ? "Live" : "Archived") : (row as unknown as Record<string, unknown>)[key]));
  return (
    <>
      <div className="tools">
        <>{search}</>
        <div className="co-tools-r">
          <ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />
        </div>
      </div>
      <DataTable
        tableId={TABLE_ID}
        columns={COLUMNS}
        visibleKeys={visible}
        columnWidths={COLUMN_WIDTHS}
        rows={sorted}
        sort={sort}
        rowKey={(row) => row.uen}
        rowHref={(row) => row.href}
        scroll={false}
        emptyText={emptyText}
        emptyHint={emptyHint}
      />
    </>
  );
}

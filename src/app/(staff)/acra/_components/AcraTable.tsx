"use client";

import type { ReactNode } from "react";
import { ColumnsChooser, MoreMenu, DataTable, StatusPill, useColumnVisibility, type DataColumn } from "@/components/ui";
import { formatAcraDate } from "../_lib/format-acra-date";

export interface AcraRow {
  uen: string;
  entityName: string;
  entityType: string | null;
  entityStatus: string;
  registrationIncorporateDate: string | null;
  primarySsic: string;
  /** The row's action, shown in the row's More menu: Open client or Add as prospect. */
  action: ReactNode;
}

const COLUMNS: readonly DataColumn<AcraRow>[] = [
  { key: "uen", label: "UEN" },
  { key: "entityName", label: "Entity name", render: (row) => <b>{row.entityName}</b> },
  { key: "entityType", label: "Type" },
  { key: "entityStatus", label: "Status", render: (row) => <StatusPill status={/^live/i.test(row.entityStatus) ? "Live" : "Archived"} /> },
  { key: "registrationIncorporateDate", label: "Incorporated", render: (row) => formatAcraDate(row.registrationIncorporateDate) || "—" },
  { key: "primarySsic", label: "Primary SSIC" },
];

const TABLE_ID = "acra-v1";
const OPTIONS = COLUMNS.map((column) => ({ key: column.key, label: column.label, required: column.key === "entityName" }));
const DEFAULT_KEYS = ["uen", "entityName", "entityType", "entityStatus", "registrationIncorporateDate"];

export interface AcraTableProps {
  rows: AcraRow[];
  /** The search box, left of the tools row. */
  search: ReactNode;
  emptyText: string;
  emptyHint?: string;
}

// The ACRA entity table (mockup): search left, Columns right (Primary SSIC starts hidden).
export function AcraTable({ rows, search, emptyText, emptyHint }: AcraTableProps) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  return (
    <>
      <div className="tools">
        <>{search}</>
        <div className="co-tools-r">
          <ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />
        </div>
      </div>
      <DataTable
        columns={COLUMNS}
        visibleKeys={visible}
        rows={rows}
        rowKey={(row) => row.uen}
        rowActions={(row) => <MoreMenu label={"More actions for " + row.entityName}>{() => row.action}</MoreMenu>}
        emptyText={emptyText}
        emptyHint={emptyHint}
      />
    </>
  );
}

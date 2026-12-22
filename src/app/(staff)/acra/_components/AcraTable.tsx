"use client";

import type { ReactNode } from "react";
import { ColumnsChooser, DataTable, StatusPill, useColumnVisibility, type DataColumn, type DataTableSort } from "@/components/ui";
import { ACRA_COLUMN_DEFS } from "../_lib/acra-columns";
import type { AcraRow } from "../_lib/acra-row";

export type { AcraRow };

const DATE_KEYS = ["registrationIncorporateDate", "accountDueDate", "annualReturnDate"];

const COLUMNS: readonly DataColumn<AcraRow>[] = ACRA_COLUMN_DEFS.map((def) => ({
  key: def.key,
  label: def.label,
  ...(def.sortable === false ? { sortable: false } : {}),
  ...(def.key === "entityName" ? { render: (row: AcraRow) => <b>{row.entityName}</b> } : {}),
  ...(def.key === "entityStatus" ? { render: (row: AcraRow) => <StatusPill status={/^live/i.test(row.entityStatus) ? "Live" : "Archived"} /> } : {}),
  ...(DATE_KEYS.includes(def.key) ? { render: (row: AcraRow) => row[def.key] || "—" } : {}),
}));

// Fixed column widths, so the columns stay put whatever a search returns.
const COLUMN_WIDTHS = Object.fromEntries(ACRA_COLUMN_DEFS.map((def) => [def.key, def.width]));

const TABLE_ID = "acra-v1";
const OPTIONS = COLUMNS.map((column) => ({ key: column.key, label: column.label, required: column.key === "entityName" }));
const DEFAULT_KEYS = ["uen", "entityName", "entityType", "entityStatus", "registrationIncorporateDate"];

export interface AcraTableProps {
  rows: AcraRow[];
  /** The search box, left of the tools row. */
  search: ReactNode;
  /** The order the page read the rows in; a header opens the list in that column's order, across every page. */
  sort: DataTableSort;
  emptyText: string;
  emptyHint?: string;
}

// The ACRA entity table (mockup): search left, Columns right (only the first five columns start shown). The page reads, sorts and
// cuts the rows on the server, so the table shows them as they come. A row click opens the row's action: the client for an
// entity that is one, otherwise the Add as prospect dialog.
export function AcraTable({ rows, search, sort, emptyText, emptyHint }: AcraTableProps) {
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
        tableId={TABLE_ID}
        columns={COLUMNS}
        visibleKeys={visible}
        columnWidths={COLUMN_WIDTHS}
        rows={rows}
        sort={{ ...sort, presorted: true }}
        rowKey={(row) => row.uen}
        rowHref={(row) => row.href}
        scroll={false}
        emptyText={emptyText}
        emptyHint={emptyHint}
      />
      {visible.includes("fye") ? <p className="foot-note">FYE (calculated) is worked back from the accounts due date. It is wrong if ACRA gave the company an extension of time.</p> : null}
    </>
  );
}

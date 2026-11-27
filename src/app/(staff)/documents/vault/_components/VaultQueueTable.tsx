"use client";

import type { ReactNode } from "react";
import {
  ColumnsChooser,
  DataTable,
  Pill,
  type DataColumn,
  useColumnVisibility,
} from "@/components/ui";
import type { VaultQueueRowView } from "../_lib/to-queue-row";
import { FinancialStatusPill } from "./financial/FinancialStatusPill";

const COLUMNS: DataColumn<VaultQueueRowView>[] = [
  {
    key: "fileName",
    label: "Document",
    render: (row) => (
      <span className="stack">
        <b>{row.fileName}</b>
        {row.duplicate ? <span className="vault-dup">Possible duplicate</span> : null}
      </span>
    ),
  },
  { key: "companyName", label: "Company" },
  { key: "statusLabel", label: "Status", render: (row) => <Pill tone={row.statusTone}>{row.statusLabel}</Pill> },
  { key: "category", label: "Category" },
  { key: "vendor", label: "Vendor" },
  { key: "amount", label: "Amount", numeric: true, width: "nowrap" },
  { key: "subCategory", label: "Sub-category" },
  { key: "documentNumber", label: "Doc #" },
  { key: "documentDate", label: "Doc date", width: "nowrap" },
  {
    key: "financialStatus",
    label: "Financial",
    width: "nowrap",
    render: (row) => (row.financialStatus ? <FinancialStatusPill status={row.financialStatus} /> : <span className="mut">—</span>),
  },
  { key: "documentType", label: "Type" },
  { key: "pages", label: "Pages", numeric: true },
  { key: "uploaded", label: "Uploaded", width: "nowrap" },
];

// Relative column widths: they keep their place when a search leaves no rows.
const COLUMN_WIDTHS = { fileName: 24, companyName: 16, statusLabel: "9.75rem", category: 12, vendor: 14, amount: "7.5rem", subCategory: 12, documentNumber: 11, documentDate: "7rem", financialStatus: "8.5rem", documentType: 10, pages: "5rem", uploaded: "7.5rem" };

const TABLE_ID = "vault-v2";
const OPTIONAL_KEYS: readonly string[] = ["subCategory", "documentNumber", "documentDate", "financialStatus", "documentType", "pages", "uploaded"];
const OPTIONS = COLUMNS.map((column) => ({ key: column.key, label: column.label, required: column.key === "fileName" }));
const DEFAULT_KEYS = OPTIONS.map((option) => option.key).filter((key) => !OPTIONAL_KEYS.includes(key));

export interface VaultQueueTableProps {
  rows: VaultQueueRowView[];
  /** The search text of the list, carried to each document so its page can highlight it. */
  q: string;
  /** The search and filters, shown on the left of the same row as the Columns button. */
  toolbar: ReactNode;
  /** The "…" menu with the category and company filters, after the Columns button. */
  more: ReactNode;
}

// The queue table. The document name opens the document; the Columns button chooses which columns show.
export function VaultQueueTable({ rows, q, toolbar, more }: VaultQueueTableProps) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  return (
    <>
      <div className="tools">
        <>{toolbar}</>
        <div className="co-tools-r">
          <ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />
          <>{more}</>
        </div>
      </div>
      <DataTable
        columns={COLUMNS}
        visibleKeys={visible}
        columnWidths={COLUMN_WIDTHS}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={(row) => `/documents/vault/${row.id}${q ? "?q=" + encodeURIComponent(q) : ""}`}
        emptyText="No documents to show"
        emptyHint="Upload a file or request one from a client, or try another filter."
      />
    </>
  );
}

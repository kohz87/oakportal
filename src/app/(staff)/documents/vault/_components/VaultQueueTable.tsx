"use client";

import type { ReactNode } from "react";
import {
  ColumnsChooser,
  TableToolbar,
  DataTable,
  describeEmpty,
  EmptyClear,
  Pill,
  type DataColumn,
  type DataTableSort,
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
        <b title={row.fileName}>{row.displayName}</b>
        {row.duplicate ? <span className="vault-dup">Possible duplicate</span> : null}
      </span>
    ),
  },
  { key: "companyName", label: "Company", render: (row) => <span title={row.companyFullName || undefined}>{row.companyName}</span> },
  { key: "statusLabel", sortable: false, label: "Status", render: (row) => <Pill tone={row.statusTone}>{row.statusLabel}</Pill> },
  { key: "category", label: "Category" },
  { key: "vendor", sortable: false, label: "Vendor", render: (row) => <span title={row.vendor}>{row.vendor}</span> },
  { key: "amount", sortable: false, label: "Amount", numeric: true, width: "nowrap" },
  { key: "subCategory", label: "Sub-category" },
  { key: "documentNumber", sortable: false, label: "Doc #" },
  { key: "documentDate", sortable: false, label: "Doc date", width: "nowrap" },
  {
    key: "financialStatus",
    sortable: false,
    label: "Financial",
    width: "nowrap",
    render: (row) => (row.financialStatus ? <FinancialStatusPill status={row.financialStatus} /> : <span className="mut">—</span>),
  },
  { key: "documentType", label: "Type" },
  { key: "pages", sortable: false, label: "Pages", numeric: true },
  { key: "uploaded", label: "Uploaded", width: "nowrap" },
];

// Relative column widths: they keep their place when a search leaves no rows.
const COLUMN_WIDTHS = { fileName: 30, companyName: 16, statusLabel: "9.75rem", category: 12, vendor: 14, amount: "7.5rem", subCategory: 12, documentNumber: 11, documentDate: "7rem", financialStatus: "8.5rem", documentType: 10, pages: "5rem", uploaded: "7.5rem" };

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
  /** The "…" menu with the category and company filters, before the Columns button. */
  more: ReactNode;
  /** The filters that are on, so an empty result names them, with the link that clears the search and the filters. */
  filterLabels: string[];
  clearHref: string;
  /** The order now and the list's own link, so a header can sort it (see VAULT_SORT_KEYS for the columns that do). */
  sort: DataTableSort;
}

// The queue table. The document name opens the document; the Columns button chooses which columns show.
export function VaultQueueTable({ rows, q, toolbar, more, filterLabels, clearHref, sort }: VaultQueueTableProps) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  const empty = describeEmpty({
    noun: "documents",
    search: q,
    filters: filterLabels,
    firstRun: { title: "No documents to show", hint: "Upload a file or request one from a client." },
  });
  return (
    <>
      <TableToolbar search={toolbar} more={more} columns={<ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />} />
      <DataTable
        tableId={TABLE_ID}
        columns={COLUMNS}
        visibleKeys={visible}
        columnWidths={COLUMN_WIDTHS}
        keepKeys={["statusLabel"]}
        hideFirst={["pages", "documentType", "subCategory", "documentNumber", "vendor", "category", "uploaded", "documentDate", "financialStatus"]}
        rows={rows}
        sort={sort}
        rowKey={(row) => row.id}
        rowHref={(row) => `/documents/vault/${row.id}${q ? "?q=" + encodeURIComponent(q) : ""}`}
        emptyText={empty.title}
        emptyHint={empty.hint}
        emptyAction={<EmptyClear empty={empty} href={clearHref} />}
      />
    </>
  );
}

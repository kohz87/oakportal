"use client";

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
  {
    key: "financialStatus",
    label: "Financial",
    width: "nowrap",
    render: (row) => (row.financialStatus ? <FinancialStatusPill status={row.financialStatus} /> : <span className="mut">—</span>),
  },
  { key: "category", label: "Category" },
  { key: "subCategory", label: "Sub-category" },
  { key: "documentType", label: "Type" },
  { key: "pages", label: "Pages", numeric: true },
  { key: "uploaded", label: "Uploaded", width: "nowrap" },
];

const TABLE_ID = "vault";
const OPTIONAL_KEYS: readonly string[] = ["subCategory", "documentType", "pages"];
const OPTIONS = COLUMNS.map((column) => ({ key: column.key, label: column.label, required: column.key === "fileName" }));
const DEFAULT_KEYS = OPTIONS.map((option) => option.key).filter((key) => !OPTIONAL_KEYS.includes(key));

export interface VaultQueueTableProps {
  rows: VaultQueueRowView[];
  /** The search text of the list, carried to each document so its page can highlight it. */
  q: string;
}

// The queue table. The document name opens the document; the Columns button chooses which columns show.
export function VaultQueueTable({ rows, q }: VaultQueueTableProps) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  return (
    <>
      <div className="acts table-tools">
        <ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />
      </div>
      <DataTable
        columns={COLUMNS}
        visibleKeys={visible}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={(row) => `/documents/vault/${row.id}${q ? "?q=" + encodeURIComponent(q) : ""}`}
        emptyText="No documents match"
        emptyHint="Try another filter, or upload a file."
      />
    </>
  );
}

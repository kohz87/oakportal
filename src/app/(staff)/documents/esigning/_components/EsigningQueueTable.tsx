"use client";

import { shortCompanyName } from "@/lib/labels/short-company-name";
import type { ReactNode } from "react";
import type { EmptyDescription } from "@/components/ui";
import {
  ColumnsChooser,
  TableToolbar,
  DataTable,
  StatusPill,
  type DataColumn,
  type DataTableSort,
  useColumnVisibility,
} from "@/components/ui";
import { signedText, type EnvelopeListRow } from "./envelope-list-row";

const COLUMNS: DataColumn<EnvelopeListRow>[] = [
  { key: "status", label: "Status", render: (row) => <StatusPill status={row.status} /> },
  { key: "title", label: "Envelope", render: (row) => <b>{row.title}</b>, sub: (row) => row.matched },
  { key: "companyName", label: "Company", render: (row) => (row.companyName ? shortCompanyName(row.companyName) : <span className="mut">Ad hoc</span>) },
  { key: "signedCount", sortable: false, label: "Details", render: (row) => signedText(row) },
  { key: "sentAt", label: "Sent", render: (row) => row.sentText },
  { key: "createdAt", label: "Created", render: (row) => row.createdText },
];

// Relative column widths: they keep their place when a search leaves no rows.
const COLUMN_WIDTHS = { status: "8.25rem", title: 28, companyName: 20, signedCount: 16, sentAt: "9.5rem", createdAt: "9.5rem" };

const TABLE_ID = "esigning";
const OPTIONAL_KEYS: readonly string[] = ["createdAt"];
const OPTIONS = COLUMNS.map((column) => ({ key: column.key, label: column.label, required: column.key === "title" }));
const DEFAULT_KEYS = OPTIONS.map((option) => option.key).filter((key) => !OPTIONAL_KEYS.includes(key));

export interface EsigningQueueTableProps {
  rows: EnvelopeListRow[];
  search: ReactNode;
  views: ReactNode;
  /** The words for an empty list, and the Clear button when a search or tab emptied it. */
  empty: EmptyDescription;
  emptyAction: ReactNode;
  /** The order now and the list's own link, so a header can sort it (the signing count does not sort). */
  sort: DataTableSort;
}

// The envelope table. The envelope name opens the envelope; the Columns button chooses which columns show.
export function EsigningQueueTable({ rows, search, views, empty, emptyAction, sort }: EsigningQueueTableProps) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  return (
    <>
      <TableToolbar search={search} more={views} columns={<ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />} />
      <DataTable
        columns={COLUMNS}
        visibleKeys={visible}
        columnWidths={COLUMN_WIDTHS}
        rows={rows}
        sort={sort}
        rowKey={(row) => row.id}
        rowHref={(row) => "/documents/esigning/" + row.id}
        emptyText={empty.title}
        emptyHint={empty.hint}
        emptyAction={emptyAction}
      />
    </>
  );
}

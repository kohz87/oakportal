"use client";

import type { ReactNode } from "react";
import {
  ColumnsChooser,
  DataTable,
  StatusPill,
  type DataColumn,
  useColumnVisibility,
} from "@/components/ui";
import { formatRelativeDate } from "@/lib/time/format";
import { signedText, type EnvelopeListRow } from "./envelope-list-row";

const COLUMNS: DataColumn<EnvelopeListRow>[] = [
  { key: "status", label: "Status", render: (row) => <StatusPill status={row.status} /> },
  { key: "title", label: "Envelope", render: (row) => <b>{row.title}</b> },
  { key: "companyName", label: "Company", render: (row) => row.companyName ?? <span className="mut">Ad hoc</span> },
  { key: "signedCount", label: "Details", render: (row) => signedText(row) },
  { key: "sentAt", label: "Sent", render: (row) => (row.sentAt ? formatRelativeDate(row.sentAt) : "Not sent") },
  { key: "createdAt", label: "Created", render: (row) => formatRelativeDate(row.createdAt) },
];

const TABLE_ID = "esigning";
const OPTIONAL_KEYS: readonly string[] = ["createdAt"];
const OPTIONS = COLUMNS.map((column) => ({ key: column.key, label: column.label, required: column.key === "title" }));
const DEFAULT_KEYS = OPTIONS.map((option) => option.key).filter((key) => !OPTIONAL_KEYS.includes(key));

export interface EsigningQueueTableProps {
  rows: EnvelopeListRow[];
  search: ReactNode;
  views: ReactNode;
}

// The envelope table. The envelope name opens the envelope; the Columns button chooses which columns show.
export function EsigningQueueTable({ rows, search, views }: EsigningQueueTableProps) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  return (
    <>
      <div className="tools">
        {search}
        <span className="acts">
          {views}
          <ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />
        </span>
      </div>
      <DataTable
        columns={COLUMNS}
        visibleKeys={visible}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={(row) => "/documents/esigning/" + row.id}
        emptyText="No envelopes match"
        emptyHint="Try another tab or search, or start a new envelope."
      />
    </>
  );
}

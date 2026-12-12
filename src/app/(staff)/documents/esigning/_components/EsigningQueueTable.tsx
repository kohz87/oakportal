"use client";

import Link from "next/link";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import type { EnvelopeTabKey } from "@/server/esigning/envelope-tabs";
import { wizardResumeHref } from "../new/_lib/wizard-resume-href";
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
  { key: "title", label: "Envelope", render: (row) => <b>{row.title}</b>, sub: (row) => (
    <>
      <span className="esg-row-line" title={row.identity}>{row.identity}</span>
      {row.matched ? <span className="esg-row-line" title={row.matched}>{row.matched}</span> : null}
    </>
  ) },
  { key: "companyName", label: "Company", render: (row) => (row.companyName ? shortCompanyName(row.companyName) : <span className="mut">Ad hoc</span>) },
  { key: "signedCount", sortable: false, label: "Details", render: (row) => signedText(row), sub: (row) =>
    row.followUpLines.length > 0 ? (
      <>
        {row.followUpLines.map((line) => (
          <span key={line} className="esg-row-line" title={line}>{line}</span>
        ))}
      </>
    ) : null },
  { key: "sentAt", label: "Sent", render: (row) => row.sentText },
  { key: "createdAt", label: "Created", render: (row) => row.createdText },
];

// Only on the Completed tab, and not in the Columns chooser, so saved column choices stay as they are.
const COMPLETED_COLUMN: DataColumn<EnvelopeListRow> = { key: "completedAt", label: "Completed on", render: (row) => row.completedText ?? "—" };

// Relative column widths: they keep their place when a search leaves no rows.
const COLUMN_WIDTHS = { status: "8.25rem", title: 28, companyName: 20, signedCount: 16, sentAt: "9.5rem", createdAt: "9.5rem", completedAt: "9.5rem" };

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
  tab: EnvelopeTabKey;
  /** The list's own address (tab, search, sort, page, view), which an opened envelope returns to. */
  listHref: string;
  /** Whether this person may change drafts, so a draft offers Resume. */
  canEdit: boolean;
}

// The envelope table. The envelope name opens the envelope; the Columns button chooses which columns show.
export function EsigningQueueTable({ rows, search, views, empty, emptyAction, sort, tab, listHref, canEdit }: EsigningQueueTableProps) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  return (
    <>
      <TableToolbar search={search} more={views} columns={<ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />} />
      <DataTable
        columns={tab === "done" ? [...COLUMNS, COMPLETED_COLUMN] : COLUMNS}
        visibleKeys={tab === "done" ? [...visible, "completedAt"] : visible}
        linkKey="title"
        rowActions={
          tab === "draft" && canEdit
            ? (row) => (
                <Link className="btn sm" href={wizardResumeHref(row.id, listHref)} aria-label={"Resume " + row.title}>
                  Resume
                </Link>
              )
            : undefined
        }
        columnWidths={COLUMN_WIDTHS}
        rows={rows}
        sort={sort}
        rowKey={(row) => row.id}
        rowHref={(row) => "/documents/esigning/" + row.id + "?back=" + encodeURIComponent(listHref)}
        emptyText={empty.title}
        emptyHint={empty.hint}
        emptyAction={emptyAction}
      />
    </>
  );
}

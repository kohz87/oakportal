"use client";

import type { ReactNode } from "react";
import {
  ColumnsChooser,
  TableToolbar,
  DataTable,
  type DataTableSort,
  type EmptyDescription,
  useColumnVisibility,
} from "@/components/ui";
import { envelopeHref } from "../_lib/envelope-href";
import { envelopeColumns } from "./envelope-columns";
import type { EnvelopeListRow } from "./envelope-list-row";

// Fixed columns keep their content's width; the two names share what is left and are cut with an ellipsis. The rem values decide
// when the table turns into cards, and are kept low enough that a 1366 px screen still shows the table.
export const COLUMN_WIDTHS = {
  status: "6.75rem",
  title: 29,
  companyName: 20,
  signatures: "6.75rem",
  lastActivity: "6rem",
  nextReminder: "6.25rem",
  expiresAt: "5.75rem",
  stageAt: "9rem",
  documents: "4.75rem",
  action: "5.25rem",
  open: "0rem",
};

// A new id for the new columns: a choice saved for the old table would have hidden them.
const TABLE_ID = "esigning-list";
// Every column can be hidden. "open" is not one of them: it stands in for Envelope as the row's link.
const OPTIONS = envelopeColumns("")
  .filter((column) => column.key !== "open")
  .map((column) => ({ key: column.key, label: column.label }));

export interface EsigningQueueTableProps {
  rows: EnvelopeListRow[];
  search: ReactNode;
  views: ReactNode;
  /** The words for an empty list, and the Clear button when a search or tab emptied it. */
  empty: EmptyDescription;
  emptyAction: ReactNode;
  /** The order now and the list's own link, so a header can sort it. */
  sort: DataTableSort;
  /** The list's own address (tab, search, sort, page, view), which an opened envelope returns to. */
  listHref: string;
}

// The envelope table. A row opens the envelope (a draft opens the wizard); the Columns button chooses which columns show.
export function EsigningQueueTable({ rows, search, views, empty, emptyAction, sort, listHref }: EsigningQueueTableProps) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS);
  const titleShown = visible.includes("title");
  return (
    <>
      <TableToolbar search={search} more={views} columns={<ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />} />
      <DataTable
        tableId={TABLE_ID}
        columns={envelopeColumns(listHref)}
        visibleKeys={titleShown ? visible : [...visible, "open"]}
        linkKey={titleShown ? "title" : "open"}
        columnWidths={COLUMN_WIDTHS}
        keepKeys={["status"]}
        hideFirst={["documents", "nextReminder", "lastActivity", "expiresAt", "stageAt"]}
        rows={rows}
        sort={sort}
        rowKey={(row) => row.id}
        rowHref={(row) => envelopeHref(row, listHref)}
        emptyText={empty.title}
        emptyHint={empty.hint}
        emptyAction={emptyAction}
      />
    </>
  );
}

"use client";

import { shortCompanyName } from "@/lib/labels/short-company-name";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { ColumnsChooser, DataTable, TableToolbar, describeEmpty, EmptyClear, type DataColumn, type DataTableSort, StatusPill, useColumnVisibility } from "@/components/ui";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { pruneSelection } from "@/lib/sort/prune-selection";
import { DiscardBatchDraftButton } from "../../generate/_components/DiscardBatchDraftButton";
import { RowActionLink } from "../../_lib/RowActionLink";
import { listedRowHref } from "../_lib/listed-row-href";
import { GeneratedBulkBar } from "./GeneratedBulkBar";
import { GeneratedSelectAll } from "./GeneratedSelectAll";
import { formatRelativeDate } from "@/lib/time/format";

export interface GeneratedRow {
  id: string;
  title: string;
  status: string;
  companyName: string;
  templateName: string;
  createdByName: string;
  signedAt: Date | null;
  updatedAt: Date;
  /** Set for a generation that has made nothing yet: the step it was left at. */
  step?: number;
}

// select and action are placeholder column keys for the tick boxes and the button of a row.
type TableRow = GeneratedRow & { select?: string; action?: string };

const COLUMNS: DataColumn<TableRow>[] = [
  { key: "title", label: "Document", width: "grow", render: (row) => <b className="name-whole">{row.title}</b>, sub: (row) => (row.step === undefined ? null : "Not generated yet, step " + row.step + " of 3") },
  { key: "companyName", label: "Company", width: "nowrap", render: (row) => shortCompanyName(row.companyName) },
  { key: "status", label: "Status", width: "nowrap", render: (row) => <StatusPill status={row.status} /> },
  { key: "createdByName", label: "Created by", width: "nowrap" },
  { key: "updatedAt", label: "Updated", width: "nowrap", render: (row) => formatRelativeDate(row.updatedAt) },
  { key: "templateName", label: "Template", width: "nowrap", render: (row) => row.templateName || "—" },
  { key: "signedAt", label: "Signed on", width: "nowrap", render: (row) => (row.signedAt ? formatRelativeDate(row.signedAt) : "—") },
];

const TABLE_ID = "generated";
const SELECT_COLUMN: DataColumn<TableRow> = { key: "select", label: "Select", width: "nowrap", sortable: false };
const OPTIONS = COLUMNS.map((column) => ({ key: column.key, label: column.label, required: column.key === "title" }));
const DEFAULT_KEYS = ["title", "companyName", "status", "createdByName", "updatedAt"];

export interface GeneratedTableProps {
  /** One page of documents, already in order: the page sorts the whole list in the database, then cuts it. */
  rows: GeneratedRow[];
  sort: DataTableSort;
  /** The search, shown on the left of the same row as the Columns button. */
  toolbar: ReactNode;
  statusFilter: string;
  /** The search text, so an empty result names it. */
  searchText: string;
  /** The company the list is limited to, so an empty result names it. */
  companyLabel?: string | null;
  /** Where the empty result's Clear button leads; by default the plain list. */
  clearHref?: string;
  /** What the person may do to ticked documents. */
  canUpdate?: boolean;
  canDelete?: boolean;
  canSend?: boolean;
}

// The generated documents table (one page). A draft opens where it was left in Generate documents, any other row its document; the Columns button chooses which columns show. The tick boxes are always
// there: ticking rows brings up the bulk action bar. Each row ends in one button, as in the e-signing list.
export function GeneratedTable({ rows, sort, toolbar, statusFilter, searchText, companyLabel, clearHref = "/documents/generated", canUpdate = false, canDelete = false, canSend = false }: GeneratedTableProps) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  const empty = describeEmpty({
    noun: "documents",
    search: searchText,
    filters: [...(companyLabel ? [companyLabel] : []), ...(statusFilter === "all" ? [] : ["Status: " + humanizeEnum(statusFilter)])],
    firstRun: { title: "No generated documents yet", hint: "Generate documents from a template to see them here." },
  });
  const router = useRouter();
  // Ticks only count for rows on screen: after a filter or search, ticked documents no longer shown drop out of the selection.
  const [ticked, setTicked] = useState<string[]>([]);
  const shownIds = useMemo(() => new Set(rows.map((row) => row.id)), [rows]);
  const selected = useMemo(() => pruneSelection(ticked, shownIds), [ticked, shownIds]);
  const clearSelection = useCallback(() => setTicked([]), []);
  const toggle = (id: string) => setTicked(selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id]);
  const selectColumn: DataColumn<TableRow> = {
    ...SELECT_COLUMN,
    render: (row) => <input type="checkbox" aria-label={"Select " + row.title} checked={selected.includes(row.id)} onChange={() => toggle(row.id)} />,
  };
  const actionColumn: DataColumn<TableRow> = {
    key: "action",
    label: "Action",
    width: "nowrap",
    sortable: false,
    render: (row) =>
      row.step !== undefined ? (
        <span className="esg-tip">
          <DiscardBatchDraftButton draftId={row.id} title={row.title} onDiscarded={() => router.refresh()} />
        </span>
      ) : (
        <RowActionLink href={listedRowHref(row)} text={row.status === "DRAFT" ? "Continue" : "View"} title={row.title} />
      ),
  };
  return (
    <>
      <TableToolbar search={toolbar} columns={<ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />} />
      <GeneratedSelectAll ids={rows.map((row) => row.id)} selected={selected} onChange={setTicked} />
      <DataTable
        tableId={TABLE_ID}
        columns={[selectColumn, ...COLUMNS, actionColumn]}
        visibleKeys={["select", ...visible, "action"]}
        keepKeys={["status"]}
        hideFirst={["signedAt", "templateName", "createdByName"]}
        rows={rows}
        sort={sort}
        rowKey={(row) => row.id}
        rowHref={listedRowHref}
        emptyText={empty.title}
        emptyHint={empty.hint}
        emptyAction={<EmptyClear empty={empty} href={clearHref} />}
      />
      {/* Always mounted, so a result or confirm dialog stays open while the rows it was about leave the list. */}
      <GeneratedBulkBar
        rows={rows.filter((row) => selected.includes(row.id))}
        canUpdate={canUpdate}
        canDelete={canDelete}
        canSend={canSend}
        onDone={clearSelection}
        onClear={clearSelection}
      />
    </>
  );
}

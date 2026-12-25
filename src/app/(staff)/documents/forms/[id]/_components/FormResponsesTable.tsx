"use client";

import { useCallback, useMemo, useState } from "react";
import { Button, ColumnsChooser, DataTable, describeEmpty, EmptyClear, Pill, useColumnVisibility, type DataColumn } from "@/components/ui";
import { pruneSelection } from "@/lib/sort/prune-selection";
import type { AnswerColumn } from "@/server/forms/responses/answer-columns";
import type { ResponseFilter } from "@/server/forms/responses/response-filter";
import { formatBytes } from "../../_lib/format-bytes";
import { responseCompanyLabel } from "../../_lib/response-company-label";
import { responseStatusTone } from "../../_lib/response-status-tone";
import { buildResponsesHref } from "../_lib/build-responses-href";
import { responseColumnOptions } from "../_lib/response-column-options";
import type { SubmissionTableRow } from "../_lib/with-submission-times";
import { DeleteResponsesDialog } from "./DeleteResponsesDialog";
import { ExportResponsesDialog } from "./ExportResponsesDialog";
import { ResponseAttachmentsDialog } from "./ResponseAttachmentsDialog";
import { ResponseTagsDialog } from "./ResponseTagsDialog";
import { ResponsesBulkBar } from "./ResponsesBulkBar";
import { TagPills } from "./TagPills";
import { activeFilterLabels } from "../_lib/active-filter-labels";

// The columns are keyed by "a:<question key>" and the like, which are not properties of a row, so the table types its rows with a string index.
type Row = SubmissionTableRow & Record<string, unknown>;

const SELECT_COLUMN: DataColumn<Row> = { key: "select", label: "Select", width: "nowrap", sortable: false };

export interface FormResponsesTableProps {
  formId: string;
  rows: Row[];
  /** The answer columns the form's table settings offer. Left out on the overview, which shows only the fixed columns. */
  answerColumns?: AnswerColumn[];
  columnOrder?: string[];
  /** The list's filter, for the empty text, the export and the clear link. Left out on the overview: no tick boxes, export or chooser. */
  filter?: ResponseFilter;
  /** All responses the filter matches (not just this page), for the export dialog. */
  total?: number;
  /** All responses the form has, for the export dialog's "All". */
  allCount?: number;
  canDelete?: boolean;
  canUpdate?: boolean;
}

// Responses to a form, newest first (the list is paged on the server, so there are no sort headers). The full list has a Columns chooser (the fixed columns and one per question), tick boxes with a bulk bar
// (export, delete), a files dialog per response and a tags dialog. A row opens the response. The overview shows the same rows without the tools.
export function FormResponsesTable({
  formId,
  rows,
  answerColumns = [],
  columnOrder = [],
  filter,
  total = rows.length,
  allCount = total,
  canDelete = false,
  canUpdate = false,
}: FormResponsesTableProps) {
  const full = filter !== undefined;
  const tableId = "form-responses-" + formId;
  const { options, defaultKeys } = useMemo(() => responseColumnOptions(answerColumns, columnOrder), [answerColumns, columnOrder]);
  const compactKeys = ["respondent", "company", "submittedText", "status", "flagged"];
  const [visible, setVisible] = useColumnVisibility(tableId, options, defaultKeys);
  const [ticked, setTicked] = useState<string[]>([]);
  const [filesOf, setFilesOf] = useState<Row | null>(null);
  const [tagsOf, setTagsOf] = useState<Row | null>(null);
  const [exportOpen, setExportOpen] = useState<"all" | "selected" | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const shownIds = useMemo(() => new Set(rows.map((row) => row.id)), [rows]);
  // Ticks only count for rows on screen: after a page or filter change, ticked responses that are not shown drop out.
  const selected = useMemo(() => pruneSelection(ticked, shownIds), [ticked, shownIds]);
  const clearSelection = useCallback(() => setTicked([]), []);
  const toggle = (id: string) => setTicked(selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id]);
  const allTicked = rows.length > 0 && rows.every((row) => selected.includes(row.id));
  const columns = useMemo<DataColumn<Row>[]>(() => {
    const fixed: DataColumn<Row>[] = [
      { key: "respondent", label: "Respondent", render: (row) => <b>{row.respondentName ?? row.respondentEmail ?? "Unnamed respondent"}</b>, sub: (row) => (row.respondentName && row.respondentName !== row.respondentEmail ? row.respondentEmail : null) },
      { key: "company", label: "Company", render: (row) => (row.companyHidden ? "Linked (you can't view this company)" : responseCompanyLabel(row.companyName, row.givenCompanyName)) },
      { key: "submittedText", label: "Submitted", width: "nowrap", render: (row) => row.submittedText },
      { key: "status", label: "Status", render: (row) => <Pill tone={responseStatusTone(row.status)}>{row.status}</Pill> },
      { key: "tags", label: "Tags", sortable: false, render: (row) => (row.tags.length > 0 ? <TagPills tags={row.tags} /> : <span className="mut">—</span>) },
      {
        key: "attachments",
        label: "Attachments",
        width: "nowrap",
        render: (row) =>
          row.attachments.length === 0 ? (
            <span className="mut">—</span>
          ) : (
            <button type="button" className="files-button" onClick={() => setFilesOf(row)}>
              {row.attachments.length + (row.attachments.length === 1 ? " file" : " files")}
            </button>
          ),
      },
      {
        key: "flagged",
        label: "AI review",
        render: (row) => (row.aiReview.tone === "grey" ? <span className="mut">{row.aiReview.text}</span> : <Pill tone={row.aiReview.tone}>{row.aiReview.text}</Pill>),
      },
    ];
    const answers: DataColumn<Row>[] = answerColumns.map((column) => ({
      key: "a:" + column.key,
      label: column.label,
      render: (row) => row.cells[column.key] || <span className="mut">—</span>,
      // An answer given under another wording than the column's says which.
      sub: (row) => (row.askedAs[column.key] ? "Asked: " + row.askedAs[column.key] : null),
    }));
    return [...fixed, ...answers];
  }, [answerColumns]);
  const empty = describeEmpty({
    noun: "responses",
    search: filter?.q,
    filters: filter ? activeFilterLabels(filter) : [],
    firstRun: { title: "No responses yet", hint: "Responses appear here once people submit the form." },
  });
  const shownKeys = full ? ["select", ...visible] : compactKeys;
  // The columns follow the saved order (the chooser's order), not the order they were built in.
  const position = new Map(options.map((option, index) => [option.key, index]));
  const inOrder = [...columns].sort((a, b) => (position.get(a.key) ?? 0) - (position.get(b.key) ?? 0));
  const base = full ? [SELECT_COLUMN, ...inOrder] : columns;
  const withSelect = base.map((column) =>
    column.key === "select"
      ? { ...column, render: (row: Row) => <input type="checkbox" aria-label={"Select " + (row.respondentName ?? "response " + row.reference)} checked={selected.includes(row.id)} onChange={() => toggle(row.id)} /> }
      : column,
  );
  return (
    <>
      {full ? (
        <div className="tools">
          <div className="responses-actions">
            <Button onClick={() => setExportOpen(selected.length > 0 ? "selected" : "all")} icon="docs">
              Export to Excel
            </Button>
            <Button size="sm" variant="ghost" disabled={rows.length === 0} onClick={() => setTicked(allTicked ? [] : rows.map((row) => row.id))}>
              {allTicked ? "Clear selection" : "Select all shown"}
            </Button>
          </div>
          <ColumnsChooser tableId={tableId} columns={options} value={visible} onChange={setVisible} />
        </div>
      ) : null}
      <DataTable
        tableId={tableId}
        columns={withSelect}
        visibleKeys={shownKeys}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={(row) => "/documents/forms/" + formId + "/responses/" + row.id}
        rowActions={full && canUpdate ? (row) => <Button size="sm" onClick={() => setTagsOf(row)}>Tags</Button> : undefined}
        emptyText={empty.title}
        emptyHint={empty.hint}
        emptyAction={filter ? <EmptyClear empty={empty} href={buildResponsesHref(formId, { status: "all", q: "", tags: [], notTags: [], from: null, to: null })} /> : undefined}
      />
      {full && selected.length > 0 ? (
        <ResponsesBulkBar count={selected.length} canDelete={canDelete} onExport={() => setExportOpen("selected")} onDelete={() => setDeleteOpen(true)} onClear={clearSelection} />
      ) : null}
      {filesOf ? (
        <ResponseAttachmentsDialog
          formId={formId}
          submissionId={filesOf.id}
          title={filesOf.respondentName ?? "response " + filesOf.reference}
          files={filesOf.attachments.map((file) => ({ uploadId: file.uploadId, name: file.name, sizeText: file.sizeBytes === null ? "" : formatBytes(file.sizeBytes) }))}
          open
          onClose={() => setFilesOf(null)}
        />
      ) : null}
      {tagsOf ? <ResponseTagsDialog formId={formId} submissionId={tagsOf.id} tags={tagsOf.tags} open onClose={() => setTagsOf(null)} /> : null}
      {full && exportOpen ? (
        <ExportResponsesDialog formId={formId} filter={filter} ids={selected} total={total} allCount={allCount} open initialScope={exportOpen} onClose={() => setExportOpen(null)} />
      ) : null}
      {deleteOpen ? (
        <DeleteResponsesDialog
          formId={formId}
          ids={selected}
          open
          onClose={() => setDeleteOpen(false)}
          onDone={() => {
            setDeleteOpen(false);
            clearSelection();
          }}
        />
      ) : null}
    </>
  );
}

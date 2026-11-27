"use client";

import { shortCompanyName } from "@/lib/labels/short-company-name";
import { ColumnsChooser, DataTable, ProgressBar, useColumnVisibility, type DataColumn } from "@/components/ui";
import { formatRelativeDateTime } from "@/lib/time/format";
import type { DraftRow } from "@/server/forms/list-drafts";

const COLUMNS: DataColumn<DraftRow>[] = [
  {
    key: "respondentEmail",
    label: "Respondent",
    render: (row) => <b>{row.respondentEmail ?? row.respondentName ?? "Unnamed"}</b>,
  },
  { key: "companyName", label: "Company", render: (row) => (row.companyName ? shortCompanyName(row.companyName) : "New company") },
  { key: "progress", label: "Progress", render: (row) => (
      <span className="frm-progress">
        <ProgressBar value={row.progress} label="Progress" className="frm-progress-bar" />
        {row.progress + "%"}
      </span>
    ),
  },
  { key: "lastSavedAt", label: "Last saved", width: "nowrap", render: (row) => formatRelativeDateTime(row.lastSavedAt) },
  { key: "expiresAt", label: "Link expires", width: "nowrap", render: (row) => formatRelativeDateTime(row.expiresAt) },
];

const TABLE_ID = "form-drafts";
const OPTIONS = COLUMNS.map((column) => ({ key: column.key, label: column.label, required: column.key === "respondentEmail" }));
const DEFAULT_KEYS = OPTIONS.map((option) => option.key);

export interface FormDraftsTableProps {
  formId: string;
  rows: DraftRow[];
}

// Saved drafts that are still in date, with a Columns chooser. A row opens the draft.
export function FormDraftsTable({ formId, rows }: FormDraftsTableProps) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  return (
    <>
      <div className="tools">
        <span />
        <ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />
      </div>
      <DataTable
        columns={COLUMNS}
        visibleKeys={visible}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={(row) => "/documents/forms/" + formId + "/drafts/" + row.id}
        emptyText="No saved drafts"
        emptyHint="People who save part of the form appear here for 30 days."
      />
    </>
  );
}

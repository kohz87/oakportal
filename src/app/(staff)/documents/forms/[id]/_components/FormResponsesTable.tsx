"use client";

import { shortCompanyName } from "@/lib/labels/short-company-name";
import { ColumnsChooser, DataTable, Pill, useColumnVisibility, type DataColumn } from "@/components/ui";
import { formatRelativeDateTime } from "@/lib/time/format";
import { responseStatusTone } from "../../_lib/response-status-tone";
import type { SubmissionRow } from "@/server/forms/list-submissions";

const COLUMNS: DataColumn<SubmissionRow>[] = [
  {
    key: "respondentName",
    label: "Respondent",
    render: (row) => <b>{row.respondentName ?? "Unnamed respondent"}</b>,
    sub: (row) => row.respondentEmail,
  },
  { key: "companyName", label: "Company", render: (row) => (row.companyName ? shortCompanyName(row.companyName) : "New company") },
  { key: "submittedAt", label: "Submitted", width: "nowrap", render: (row) => formatRelativeDateTime(row.submittedAt) },
  { key: "status", label: "Status", render: (row) => <Pill tone={responseStatusTone(row.status)}>{row.status}</Pill> },
  {
    key: "flagged",
    label: "AI review",
    render: (row) => (row.flagged ? <Pill tone="amber">Check</Pill> : <span className="mut">No issues</span>),
  },
];

const TABLE_ID = "form-responses";
const OPTIONS = COLUMNS.map((column) => ({ key: column.key, label: column.label, required: column.key === "respondentName" }));
const DEFAULT_KEYS = OPTIONS.map((option) => option.key);

export interface FormResponsesTableProps {
  formId: string;
  rows: SubmissionRow[];
}

// Responses to a form, newest first, with a Columns chooser. A row opens the response.
export function FormResponsesTable({ formId, rows }: FormResponsesTableProps) {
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
        rowHref={(row) => "/documents/forms/" + formId + "/responses/" + row.id}
        emptyText="No responses yet"
        emptyHint="Responses appear here once people submit the form."
      />
    </>
  );
}

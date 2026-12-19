"use client";

import { useMemo } from "react";
import { ColumnsChooser, DataTable, Pill, useColumnVisibility, useTableSort, type DataColumn } from "@/components/ui";
import { responseCompanyLabel } from "../../_lib/response-company-label";
import { responseStatusTone } from "../../_lib/response-status-tone";
import type { SubmissionTableRow } from "../_lib/with-submission-times";

const OPTIONS = [
  { key: "respondentName", label: "Respondent", required: true },
  { key: "companyName", label: "Company", required: false },
  { key: "submittedText", label: "Submitted", required: false },
  { key: "status", label: "Status", required: false },
  { key: "flagged", label: "AI review", required: false },
];
const TABLE_ID = "form-responses";
const SORT_KEYS = ["respondentName", "companyName", "submittedText", "status", "flagged"];
const DEFAULT_KEYS = OPTIONS.map((option) => option.key);

export interface FormResponsesTableProps {
  formId: string;
  rows: SubmissionTableRow[];
  /** Whether an AI connector is set up. Without one the AI review column says Off instead of "No issues". */
  hasAiConnector?: boolean;
}

// Responses to a form, newest first, with a Columns chooser. A row opens the response.
export function FormResponsesTable({ formId, rows, hasAiConnector = true }: FormResponsesTableProps) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  const columns = useMemo<DataColumn<SubmissionTableRow>[]>(
    () => [
      {
        key: "respondentName",
        label: "Respondent",
        render: (row) => <b>{row.respondentName ?? "Unnamed respondent"}</b>,
        sub: (row) => row.respondentEmail,
      },
      { key: "companyName", label: "Company", render: (row) => responseCompanyLabel(row.companyName, row.givenCompanyName) },
      { key: "submittedText", label: "Submitted", width: "nowrap", render: (row) => row.submittedText },
      { key: "status", label: "Status", render: (row) => <Pill tone={responseStatusTone(row.status)}>{row.status}</Pill> },
      {
        key: "flagged",
        label: "AI review",
        render: (row) => (row.flagged ? <Pill tone="amber">Check</Pill> : <span className="mut">{hasAiConnector ? "No issues" : "Off"}</span>),
      },
    ],
    [hasAiConnector],
  );
  // Submitted sorts by the time itself; the others by the words shown.
  const { rows: sorted, sort } = useTableSort(rows, SORT_KEYS, (row, key) =>
    key === "submittedText" ? row.submittedAtMs : key === "flagged" ? (row.flagged ? "Check" : hasAiConnector ? "No issues" : "Off") : key === "companyName" ? responseCompanyLabel(row.companyName, row.givenCompanyName) : key === "respondentName" ? (row.respondentName ?? "Unnamed respondent") : (row as unknown as Record<string, unknown>)[key],
  );
  return (
    <>
      <div className="tools">
        <span />
        <ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />
      </div>
      <DataTable
        tableId={TABLE_ID}
        columns={columns}
        visibleKeys={visible}
        rows={sorted}
        sort={sort}
        rowKey={(row) => row.id}
        rowHref={(row) => "/documents/forms/" + formId + "/responses/" + row.id}
        emptyText="No responses yet"
        emptyHint="Responses appear here once people submit the form."
      />
    </>
  );
}

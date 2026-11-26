import { DataTable, Pill, type DataColumn } from "@/components/ui";
import { formatDateTime } from "@/lib/time/format";
import { responseStatusTone } from "../../_lib/response-status-tone";
import type { SubmissionRow } from "@/server/forms/list-submissions";

const COLUMNS: DataColumn<SubmissionRow>[] = [
  {
    key: "respondentName",
    label: "Respondent",
    render: (row) => (
      <span className="stack">
        <b>{row.respondentName ?? "Unnamed respondent"}</b>
        {row.respondentEmail ? <span className="mut">{row.respondentEmail}</span> : null}
      </span>
    ),
  },
  { key: "companyName", label: "Company", render: (row) => row.companyName ?? "New company" },
  { key: "submittedAt", label: "Submitted", width: "nowrap", render: (row) => formatDateTime(row.submittedAt) },
  { key: "status", label: "Status", render: (row) => <Pill tone={responseStatusTone(row.status)}>{row.status}</Pill> },
];

export interface FormResponsesTableProps {
  formId: string;
  rows: SubmissionRow[];
}

// Responses to a form, newest first. A row opens the response.
export function FormResponsesTable({ formId, rows }: FormResponsesTableProps) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={rows}
      rowKey={(row) => row.id}
      rowHref={(row) => "/documents/forms/" + formId + "/responses/" + row.id}
      emptyText="No responses yet"
      emptyHint="Responses appear here once people submit the form."
    />
  );
}

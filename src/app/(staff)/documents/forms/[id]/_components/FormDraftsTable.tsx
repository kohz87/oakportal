import { DataTable, ProgressBar, type DataColumn } from "@/components/ui";
import { formatDateTime } from "@/lib/time/format";
import type { DraftRow } from "@/server/forms/list-drafts";

const COLUMNS: DataColumn<DraftRow>[] = [
  {
    key: "respondentEmail",
    label: "Respondent",
    render: (row) => <b>{row.respondentEmail ?? row.respondentName ?? "Unnamed"}</b>,
  },
  { key: "companyName", label: "Company", render: (row) => row.companyName ?? "New company" },
  { key: "progress", label: "Progress", render: (row) => (
      <span className="frm-progress">
        <ProgressBar value={row.progress} label="Progress" className="frm-progress-bar" />
        {row.progress + "%"}
      </span>
    ),
  },
  { key: "lastSavedAt", label: "Last saved", width: "nowrap", render: (row) => formatDateTime(row.lastSavedAt) },
  { key: "expiresAt", label: "Link expires", width: "nowrap", render: (row) => formatDateTime(row.expiresAt) },
];

export interface FormDraftsTableProps {
  formId: string;
  rows: DraftRow[];
}

// Saved drafts that are still in date. A row opens the draft.
export function FormDraftsTable({ formId, rows }: FormDraftsTableProps) {
  return (
    <DataTable
      columns={COLUMNS}
      rows={rows}
      rowKey={(row) => row.id}
      rowHref={(row) => "/documents/forms/" + formId + "/drafts/" + row.id}
      emptyText="No saved drafts"
      emptyHint="People who save part of the form appear here for 30 days."
    />
  );
}

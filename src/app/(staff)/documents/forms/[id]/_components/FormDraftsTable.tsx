"use client";

import { ColumnsChooser, DataTable, ProgressBar, useColumnVisibility, type DataColumn, type DataTableSort } from "@/components/ui";
import { DraftRowActions } from "../drafts/[did]/_components/DraftRowActions";
import { responseCompanyLabel } from "../../_lib/response-company-label";
import type { DraftTableRow } from "../_lib/with-draft-times";

const COLUMNS: DataColumn<DraftTableRow>[] = [
  {
    key: "respondentEmail",
    label: "Respondent",
    render: (row) => <b>{row.respondentName ?? row.respondentEmail ?? "Unnamed respondent"}</b>,
    sub: (row) => (row.respondentName && row.respondentName !== row.respondentEmail ? row.respondentEmail : null),
  },
  { key: "companyName", label: "Company", render: (row) => responseCompanyLabel(row.companyName) },
  { key: "progress", label: "Progress", render: (row) => (
      <span className="frm-progress">
        <ProgressBar value={row.progress} label="Progress" className="frm-progress-bar" />
        {row.progress + "%"}
      </span>
    ),
  },
  { key: "lastSavedText", label: "Last saved", width: "nowrap", render: (row) => row.lastSavedText },
  { key: "expiresText", label: "Link expires", width: "nowrap", render: (row) => row.expiresText },
];

const TABLE_ID = "form-drafts";
const OPTIONS = COLUMNS.map((column) => ({ key: column.key, label: column.label, required: column.key === "respondentEmail" }));
const DEFAULT_KEYS = OPTIONS.map((option) => option.key);

export interface FormDraftsTableProps {
  formId: string;
  /** The person may extend a draft (forms update). */
  canExtend: boolean;
  /** The person may delete a draft (forms delete). */
  canDelete: boolean;
  /** One page of drafts, already in order (the page sorts the whole list, then cuts it). */
  rows: DraftTableRow[];
  sort: DataTableSort;
}

// Saved drafts that are still in date, with a Columns chooser. A row opens the draft.
export function FormDraftsTable({ formId, rows, canExtend, canDelete, sort }: FormDraftsTableProps) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  return (
    <>
      <div className="tools">
        <span />
        <ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />
      </div>
      <DataTable
        tableId={TABLE_ID}
        columns={COLUMNS}
        visibleKeys={visible}
        rows={rows}
        sort={sort}
        rowKey={(row) => row.id}
        rowHref={(row) => "/documents/forms/" + formId + "/drafts/" + row.id}
        rowActions={(row) => <DraftRowActions formId={formId} row={{ id: row.id, expiresOn: row.expiresOn, who: row.respondentName ?? row.respondentEmail ?? "Unnamed respondent" }} canExtend={canExtend} canDelete={canDelete} />}
        emptyText="No saved drafts"
        emptyHint="People who save part of the form appear here until their link runs out."
      />
    </>
  );
}

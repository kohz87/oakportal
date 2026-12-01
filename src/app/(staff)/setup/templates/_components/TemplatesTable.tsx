"use client";

import { useState, type ReactNode } from "react";
import { ColumnsChooser, DataTable, MoreMenu, Pill, useColumnVisibility, useTableSort, type DataColumn } from "@/components/ui";
import { wordTemplateNeedsText } from "@/lib/templates/oak-doc/word-template-needs-text";
import { WORD_TEMPLATE_MISMATCH_HINT, WORD_TEMPLATE_HINT, WORD_TEMPLATE_LABEL } from "@/lib/templates/word-template-notes";
import { formatRelativeDate } from "@/lib/time/format";
import { TEMPLATE_CATEGORY_LABELS } from "../../_lib/template-options";
import type { TemplateListRow } from "../_lib/template-rows";

const COLUMNS: DataColumn<TemplateListRow>[] = [
  {
    key: "name",
    label: "Template",
    render: (row) => <b>{row.name}</b>,
    sub: (row) => (row.wordTemplate ? WORD_TEMPLATE_LABEL + ". " + (row.wordFileMissing ? (row.wordFileState === "mismatch" ? WORD_TEMPLATE_MISMATCH_HINT : WORD_TEMPLATE_HINT) : wordTemplateNeedsText(row.wordNeeds)) : null),
  },
  { key: "category", label: "Category", render: (row) => <Pill tone="blue">{TEMPLATE_CATEGORY_LABELS[row.category] ?? row.category}</Pill> },
  { key: "isActive", label: "Status", render: (row) => (row.isActive ? <Pill tone="green">Active</Pill> : <Pill tone="grey">Inactive</Pill>) },
  { key: "version", label: "Version", render: (row) => "v" + row.version },
  { key: "documents", label: "Documents", numeric: true },
  { key: "updatedAt", label: "Updated", render: (row) => formatRelativeDate(row.updatedAt) },
];

const SORT_KEYS = ["name", "category", "isActive", "version", "documents", "updatedAt"];

const TABLE_ID = "templates";
const OPTIONS = COLUMNS.map((column) => ({ key: column.key, label: column.label, required: column.key === "name" }));
const DEFAULT_KEYS = ["name", "category", "isActive", "version", "documents"];

// The templates table: search on the left, Columns and a single "…" on the right, as in the mockup. A row opens Generate with
// that template; the "…" switches rows to open the editor instead (to change the wording and preview the PDF). A Word template
// always opens its own page (download or replace its Word file); without its file it cannot be generated from.
export function TemplatesTable({ rows, toolbar }: { rows: TemplateListRow[]; toolbar: ReactNode }) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  const [editing, setEditing] = useState(false);
  // Category and status sort by the words shown, not the stored codes.
  const { rows: sorted, sort } = useTableSort(rows, SORT_KEYS, (row, key) =>
    key === "category" ? (TEMPLATE_CATEGORY_LABELS[row.category] ?? row.category) : key === "isActive" ? (row.isActive ? "Active" : "Inactive") : (row as Record<string, unknown>)[key],
  );
  return (
    <>
      <div className="tools">
        {toolbar}
        <div className="tools-r">
          <ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />
          <MoreMenu label="More actions for templates">
            {(close) => (
              <button type="button" onClick={() => { setEditing(!editing); close(); }}>
                {editing ? "Open templates to generate" : "Open templates to edit"}
              </button>
            )}
          </MoreMenu>
        </div>
      </div>
      {editing ? <span className="foot-note">Rows open the editor. Use the … menu to go back to generating.</span> : null}
      <DataTable
        columns={COLUMNS}
        visibleKeys={visible}
        rows={sorted}
        sort={sort}
        rowKey={(row) => row.id}
        rowHref={(row) =>
          row.wordTemplate && (editing || row.wordFileMissing)
            ? "/setup/templates/" + row.id
            : editing
              ? "/setup/templates/" + row.id
              : "/documents/generate?template=" + row.id
        }
        emptyText="No templates yet"
        emptyHint="Create a template to generate documents from it."
      />
    </>
  );
}

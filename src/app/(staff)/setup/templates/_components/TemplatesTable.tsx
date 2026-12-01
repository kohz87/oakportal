"use client";

import { useState, type ReactNode } from "react";
import { ColumnsChooser, DataTable, Pill, SegmentedControl, useColumnVisibility, useTableSort, type DataColumn } from "@/components/ui";
import { wordTemplateNeedsText } from "@/lib/templates/oak-doc/word-template-needs-text";
import { WORD_TEMPLATE_MISMATCH_HINT, WORD_TEMPLATE_HINT, WORD_TEMPLATE_LABEL } from "@/lib/templates/word-template-notes";
import { formatRelativeDate } from "@/lib/time/format";
import { TEMPLATE_CATEGORY_LABELS } from "../../_lib/template-options";
import { templateRowHref } from "../_lib/template-row-href";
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

// The templates table: search on the left, Columns and a "Click a row to: Generate | Edit" switch on the right. A row opens Generate with
// that template, or the editor (to change the wording and preview the PDF) when Edit is chosen. A Word template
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
          <span className="mut">Click a row to:</span>
          <SegmentedControl
            label="What clicking a template row does"
            compact
            items={[
              { value: "generate", label: "Generate" },
              { value: "edit", label: "Edit" },
            ]}
            value={editing ? "edit" : "generate"}
            onChange={(next) => setEditing(next === "edit")}
          />
        </div>
      </div>
      {editing ? <span className="foot-note">Rows open the editor. Choose Generate to go back to generating documents.</span> : null}
      <DataTable
        columns={COLUMNS}
        visibleKeys={visible}
        rows={sorted}
        sort={sort}
        rowKey={(row) => row.id}
        rowHref={(row) => templateRowHref(row, editing)}
        emptyText="No templates yet"
        emptyHint="Create a template to generate documents from it."
      />
    </>
  );
}

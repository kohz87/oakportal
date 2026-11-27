"use client";

import type { ReactNode } from "react";
import { ColumnsChooser, DataTable, EditRowLink, Pill, useColumnVisibility, type DataColumn } from "@/components/ui";
import { formatRelativeDate } from "@/lib/time/format";
import { TEMPLATE_CATEGORY_LABELS } from "../../_lib/template-options";
import type { TemplateListRow } from "../_lib/template-rows";

const COLUMNS: DataColumn<TemplateListRow>[] = [
  { key: "name", label: "Template", render: (row) => <b>{row.name}</b> },
  { key: "category", label: "Category", render: (row) => <Pill tone="blue">{TEMPLATE_CATEGORY_LABELS[row.category] ?? row.category}</Pill> },
  { key: "isActive", label: "Status", render: (row) => (row.isActive ? <Pill tone="green">Active</Pill> : <Pill tone="grey">Inactive</Pill>) },
  { key: "version", label: "Version", render: (row) => "v" + row.version },
  { key: "documents", label: "Documents", numeric: true },
  { key: "fieldCount", label: "Fields", numeric: true },
  { key: "updatedAt", label: "Updated", render: (row) => formatRelativeDate(row.updatedAt) },
];

const TABLE_ID = "templates";
const OPTIONS = COLUMNS.map((column) => ({ key: column.key, label: column.label, required: column.key === "name" }));
const DEFAULT_KEYS = ["name", "category", "isActive", "version", "documents"];

// The templates table: search on the left, the Columns button on the right. A row opens Generate with that template; Edit opens the editor.
export function TemplatesTable({ rows, toolbar }: { rows: TemplateListRow[]; toolbar: ReactNode }) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  return (
    <>
      <div className="tools">
        {toolbar}
        <ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />
      </div>
      <DataTable
        columns={COLUMNS}
        visibleKeys={visible}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={(row) => "/documents/generate?template=" + row.id}
        rowActions={(row) => <EditRowLink href={"/setup/templates/" + row.id} label={"Edit " + row.name} />}
        emptyText="No templates yet"
        emptyHint="Create a Word template to generate documents from it."
      />
    </>
  );
}

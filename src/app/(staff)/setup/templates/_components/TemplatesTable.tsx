"use client";

import type { ReactNode } from "react";
import { ColumnsChooser, DataTable, describeEmpty, EmptyClear, Pill, SegmentedControl, useColumnVisibility, useTableSort, type DataColumn } from "@/components/ui";
import { usePagedRows } from "@/components/ui/use-paged-rows";
import { useTabKey } from "@/components/ui/use-tab-key";
import { useTabMemory } from "@/components/ui/use-tab-memory";
import { wordTemplateNeedsText } from "@/lib/templates/oak-doc/word-template-needs-text";
import { WORD_TEMPLATE_MISMATCH_HINT, WORD_TEMPLATE_HINT, WORD_TEMPLATE_LABEL } from "@/lib/templates/word-template-notes";
import { formatRelativeDate } from "@/lib/time/format";
import { TEMPLATE_CATEGORY_LABELS } from "../../_lib/template-options";
import { MoveToBinBar } from "../../bin/_components/MoveToBinBar";
import { TickRow } from "../../bin/_components/TickRow";
import { useTickedRows } from "../../bin/_lib/use-ticked-rows";
import { GeneratedSelectAll } from "../../../documents/generated/_components/GeneratedSelectAll";
import { templateRowHref } from "../_lib/template-row-href";
import type { TemplateListRow } from "../_lib/template-rows";
import { TemplateMoreMenu } from "./TemplateMoreMenu";

// select is a placeholder column key for the tick boxes.
type TableRow = TemplateListRow & { select?: string };

const COLUMNS: DataColumn<TableRow>[] = [
  {
    key: "name",
    label: "Template",
    render: (row) => <b>{row.name}</b>,
    sub: (row) => (row.wordTemplate ? WORD_TEMPLATE_LABEL + ". " + (row.wordFileMissing ? (row.wordFileState === "mismatch" ? WORD_TEMPLATE_MISMATCH_HINT : WORD_TEMPLATE_HINT) : wordTemplateNeedsText(row.wordNeeds)) : null),
  },
  { key: "category", label: "Category", render: (row) => <Pill tone="grey">{TEMPLATE_CATEGORY_LABELS[row.category] ?? row.category}</Pill> },
  { key: "isActive", label: "Status", render: (row) => (row.isActive ? <Pill tone="green">Active</Pill> : <Pill tone="grey">Inactive</Pill>) },
  { key: "version", label: "Version", render: (row) => "v" + row.version },
  { key: "documents", label: "Documents", numeric: true },
  { key: "updatedAt", label: "Updated", render: (row) => formatRelativeDate(row.updatedAt) },
];

const SORT_KEYS = ["name", "category", "isActive", "version", "documents", "updatedAt"];

const TABLE_ID = "templates";
const OPTIONS = COLUMNS.map((column) => ({ key: column.key, label: column.label, required: column.key === "name" }));
const DEFAULT_KEYS = ["name", "category", "isActive", "version", "documents"];

// The templates table: search on the left, Columns and a "Click a row to: Use template | Edit template" switch on the right. A row opens Generate with
// that template, or the editor (to change the wording and preview the PDF) when Edit template is chosen. A Word template
// without its file, and any template that is off, opens its own page (nothing can be generated from it). Each row has a "…" menu:
// Edit and Turn on or off for people who may change templates, Duplicate for people who may create them, Move to recycle bin for people who may delete them, and History for
// everyone who sees the list. People who may delete also have tick boxes, for the same with several.
export function TemplatesTable({ rows, toolbar, search = "", category = "", older = false, canCreate = false, canUpdate = false, canDelete = false }: { rows: TemplateListRow[]; toolbar: ReactNode; search?: string; category?: string; older?: boolean; canCreate?: boolean; canUpdate?: boolean; canDelete?: boolean }) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  const [mode, setMode] = useTabMemory<string>(useTabKey("template-mode"), "generate");
  const editing = mode === "edit";
  const pageKey = useTabKey("templates-page");
  // Category and status sort by the words shown, not the stored codes.
  const { rows: sorted, sort } = useTableSort(rows, SORT_KEYS, (row, key) =>
    key === "category" ? (TEMPLATE_CATEGORY_LABELS[row.category] ?? row.category) : key === "isActive" ? (row.isActive ? "Active" : "Inactive") : (row as Record<string, unknown>)[key],
  );
  const paged = usePagedRows(sorted, ["template", "templates"], [search, category, older, sort.current?.key, sort.current?.dir].join("|"), 50, false, pageKey);
  const ticks = useTickedRows(paged.rows);
  const selectColumn: DataColumn<TableRow> = { key: "select", label: "Select", width: "nowrap", sortable: false, render: (row) => <TickRow name={row.name} ticked={ticks.ids.includes(row.id)} onToggle={() => ticks.toggle(row.id)} /> };
  const empty = describeEmpty({
    noun: "templates",
    search,
    filters: [...(category ? ["Category: " + (TEMPLATE_CATEGORY_LABELS[category] ?? category)] : []), ...(older ? ["Older conversion"] : [])],
    firstRun: { title: "No templates yet", hint: "Create a template to generate documents from it." },
  });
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
              { value: "generate", label: "Use template" },
              { value: "edit", label: "Edit template" },
            ]}
            value={editing ? "edit" : "generate"}
            onChange={setMode}
          />
        </div>
      </div>
      {editing ? <span className="foot-note">Rows open the editor. Choose Use template to go back to generating documents.</span> : null}
      {canDelete ? <GeneratedSelectAll ids={paged.rows.map((row) => row.id)} selected={ticks.ids} onChange={ticks.set} /> : null}
      <DataTable
        tableId={TABLE_ID}
        columns={canDelete ? [selectColumn, ...COLUMNS] : COLUMNS}
        visibleKeys={canDelete ? ["select", ...visible] : visible}
        rows={paged.rows}
        sort={sort}
        rowKey={(row) => row.id}
        rowHref={(row) => templateRowHref(row, editing)}
        rowActions={(row) => (
          <TemplateMoreMenu
            templateId={row.id}
            name={row.name}
            editHref={row.wordTemplate || !canUpdate ? undefined : templateRowHref(row, true)}
            historyHref={"/setup/templates/" + row.id + "/history"}
            canDuplicate={canCreate}
            switchKind={canUpdate ? (row.isActive ? "off" : "on") : undefined}
            canDelete={canDelete}
          />
        )}
        emptyText={empty.title}
        emptyHint={empty.hint}
        emptyAction={<EmptyClear empty={empty} href="/setup/templates" />}
      />
      {paged.pager}
      {canDelete ? <MoveToBinBar kind="template" items={ticks.rows} onClear={ticks.clear} /> : null}
    </>
  );
}

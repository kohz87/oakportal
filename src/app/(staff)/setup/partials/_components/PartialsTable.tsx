"use client";

import { ColumnsChooser, DataTable, Pill, useColumnVisibility, useTableSort, type DataColumn } from "@/components/ui";
import { usePagedRows } from "@/components/ui/use-paged-rows";
import { useTabKey } from "@/components/ui/use-tab-key";
import { formatRelativeDate } from "@/lib/time/format";
import { PARTIAL_CATEGORY_LABELS } from "../../_lib/template-options";
import { MoveToBinBar } from "../../bin/_components/MoveToBinBar";
import { TickRow } from "../../bin/_components/TickRow";
import { useTickedRows } from "../../bin/_lib/use-ticked-rows";
import { GeneratedSelectAll } from "../../../documents/generated/_components/GeneratedSelectAll";
import type { PartialListRow } from "../_lib/partial-rows";
import { SectionMoreMenu } from "./SectionMoreMenu";

// select is a placeholder column key for the tick boxes.
type TableRow = PartialListRow & { select?: string };

const COLUMNS: DataColumn<TableRow>[] = [
  { key: "label", label: "Section", render: (row) => <b>{row.label}</b> },
  { key: "name", label: "Reference", render: (row) => <code className="mono">{"{{> " + row.name + "}}"}</code> },
  { key: "category", label: "Category", render: (row) => <Pill tone="grey">{PARTIAL_CATEGORY_LABELS[row.category] ?? row.category}</Pill> },
  { key: "usedIn", label: "Used in", numeric: true, render: (row) => row.usedIn + (row.usedIn === 1 ? " template" : " templates") },
  { key: "updatedAt", label: "Updated", render: (row) => formatRelativeDate(row.updatedAt) },
];

const SORT_KEYS = ["label", "name", "category", "usedIn", "updatedAt"];

const TABLE_ID = "partials";
const OPTIONS = COLUMNS.map((column) => ({ key: column.key, label: column.label, required: column.key === "label" }));
const DEFAULT_KEYS = ["label", "name", "category", "usedIn"];

// The sections table: the Columns button on the right, a "…" menu on each row (Edit, and Move to recycle bin for people who may delete, who also have tick boxes). A row opens the section.
export function PartialsTable({ rows, canDelete = false }: { rows: PartialListRow[]; canDelete?: boolean }) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  // The category sorts by the word shown, not the stored code.
  const { rows: sorted, sort } = useTableSort(rows, SORT_KEYS, (row, key) =>
    key === "category" ? (PARTIAL_CATEGORY_LABELS[row.category] ?? row.category) : (row as Record<string, unknown>)[key],
  );
  const paged = usePagedRows(sorted, ["section", "sections"], [sort.current?.key, sort.current?.dir].join("|"), 50, false, useTabKey("partials-page"));
  const ticks = useTickedRows(paged.rows);
  const selectColumn: DataColumn<TableRow> = { key: "select", label: "Select", width: "nowrap", sortable: false, render: (row) => <TickRow name={row.label} ticked={ticks.ids.includes(row.id)} onToggle={() => ticks.toggle(row.id)} /> };
  return (
    <>
      <div className="tools">
        <span />
        <ColumnsChooser tableId={TABLE_ID} columns={OPTIONS} value={visible} onChange={setVisible} />
      </div>
      {canDelete ? <GeneratedSelectAll ids={paged.rows.map((row) => row.id)} selected={ticks.ids} onChange={ticks.set} /> : null}
      <DataTable
        tableId={TABLE_ID}
        columns={canDelete ? [selectColumn, ...COLUMNS] : COLUMNS}
        visibleKeys={canDelete ? ["select", ...visible] : visible}
        rows={paged.rows}
        sort={sort}
        rowKey={(row) => row.id}
        rowHref={(row) => "/setup/partials/" + row.id}
        rowActions={(row) => <SectionMoreMenu sectionId={row.id} name={row.label} editHref={"/setup/partials/" + row.id} canDelete={canDelete} />}
        emptyText="No sections yet"
        emptyHint="Sections are reusable wording, placed into templates with a reference."
      />
      {paged.pager}
      {canDelete ? <MoveToBinBar kind="section" items={ticks.rows.map((row) => ({ id: row.id, name: row.label }))} onClear={ticks.clear} /> : null}
    </>
  );
}

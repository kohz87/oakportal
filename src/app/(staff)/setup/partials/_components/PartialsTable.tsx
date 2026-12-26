"use client";

import { ColumnsChooser, DataTable, EditRowLink, Pill, useColumnVisibility, useTableSort, type DataColumn } from "@/components/ui";
import { usePagedRows } from "@/components/ui/use-paged-rows";
import { useTabKey } from "@/components/ui/use-tab-key";
import { formatRelativeDate } from "@/lib/time/format";
import { PARTIAL_CATEGORY_LABELS } from "../../_lib/template-options";
import type { PartialListRow } from "../_lib/partial-rows";

const COLUMNS: DataColumn<PartialListRow>[] = [
  { key: "label", label: "Section", render: (row) => (row.isWord ? <span className="svc-inline"><b>{row.label}</b><Pill tone="amber">Word file</Pill></span> : <b>{row.label}</b>) },
  { key: "name", label: "Reference", render: (row) => <code className="mono">{"{{> " + row.name + "}}"}</code> },
  { key: "category", label: "Category", render: (row) => <Pill tone="grey">{PARTIAL_CATEGORY_LABELS[row.category] ?? row.category}</Pill> },
  { key: "usedIn", label: "Used in", numeric: true, render: (row) => row.usedIn + (row.usedIn === 1 ? " template" : " templates") },
  { key: "updatedAt", label: "Updated", render: (row) => formatRelativeDate(row.updatedAt) },
];

const SORT_KEYS = ["label", "name", "category", "usedIn", "updatedAt"];

const TABLE_ID = "partials";
const OPTIONS = COLUMNS.map((column) => ({ key: column.key, label: column.label, required: column.key === "label" }));
const DEFAULT_KEYS = ["label", "name", "category", "usedIn"];

// The sections table: the Columns button on the right, an Edit button on each row. A row opens the section.
export function PartialsTable({ rows }: { rows: PartialListRow[] }) {
  const [visible, setVisible] = useColumnVisibility(TABLE_ID, OPTIONS, DEFAULT_KEYS);
  // The category sorts by the word shown, not the stored code.
  const { rows: sorted, sort } = useTableSort(rows, SORT_KEYS, (row, key) =>
    key === "category" ? (PARTIAL_CATEGORY_LABELS[row.category] ?? row.category) : (row as Record<string, unknown>)[key],
  );
  const paged = usePagedRows(sorted, ["section", "sections"], [sort.current?.key, sort.current?.dir].join("|"), 50, false, useTabKey("partials-page"));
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
        rows={paged.rows}
        sort={sort}
        rowKey={(row) => row.id}
        rowHref={(row) => "/setup/partials/" + row.id}
        rowActions={(row) => <EditRowLink href={"/setup/partials/" + row.id} label={"Edit " + row.label} />}
        emptyText="No sections yet"
        emptyHint="Sections are reusable wording, placed into templates with a reference."
      />
      {paged.pager}
    </>
  );
}

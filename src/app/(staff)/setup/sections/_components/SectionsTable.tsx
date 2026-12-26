"use client";

import { DataTable, Pill, SearchBox, SegmentedControl, useTableSort, type DataColumn } from "@/components/ui";
import { usePagedRows } from "@/components/ui/use-paged-rows";
import { useTabKey } from "@/components/ui/use-tab-key";
import { useTabMemory } from "@/components/ui/use-tab-memory";
import { SECTION_KINDS } from "@/lib/templates/library/section-kinds";
import { sectionStartLabel } from "@/lib/templates/library/section-start-label";
import { GeneratedSelectAll } from "../../../documents/generated/_components/GeneratedSelectAll";
import { MoveToBinBar } from "../../bin/_components/MoveToBinBar";
import { TickRow } from "../../bin/_components/TickRow";
import { useTickedRows } from "../../bin/_lib/use-ticked-rows";
import type { SectionRow } from "../_lib/section-rows";
import { AddSectionButton } from "./AddSectionButton";
import { SectionMoreMenu } from "./SectionMoreMenu";
import { UsedInButton } from "./UsedInButton";

// select is a placeholder column key for the tick boxes.
type TableRow = SectionRow & { select?: string };

const COLUMNS: DataColumn<TableRow>[] = [
  { key: "label", label: "Section", render: (row) => (row.isWord ? <><b>{row.label}</b> <Pill tone="amber">Word file</Pill></> : <b>{row.label}</b>) },
  { key: "kind", label: "Kind", render: (row) => SECTION_KINDS[row.kind].label },
  { key: "use", label: "Starts as", render: (row) => sectionStartLabel(row.use) },
  { key: "users", label: "Used in", render: (row) => <UsedInButton name={row.label} users={row.users} /> },
];

const KINDS = [{ value: "", label: "All" }, ...Object.entries(SECTION_KINDS).map(([value, { short }]) => ({ value, label: short }))];

// The section library: search on the left, the kind on the right. A row opens its section. People who may delete sections have tick boxes and a "…" menu on each row, to move them to the recycle bin.
export function SectionsTable({ rows, canCreate, canDelete = false }: { rows: SectionRow[]; canCreate: boolean; canDelete?: boolean }) {
  const [search, setSearch] = useTabMemory<string>(useTabKey("sections-search"), "");
  const [kind, setKind] = useTabMemory<string>(useTabKey("sections-kind"), "");
  const wanted = search.trim().toLowerCase();
  const found = rows.filter((row) => (kind === "" || row.kind === kind) && row.label.toLowerCase().includes(wanted));
  // Kind and start sort by the words shown, Used in by how many.
  const { rows: sorted, sort } = useTableSort(found, ["label", "kind", "use", "users"], (row, key) => {
    if (key === "kind") return SECTION_KINDS[row.kind].label;
    if (key === "use") return sectionStartLabel(row.use);
    return key === "users" ? (row.users ? row.users.count + row.users.serviceCount : 0) : row.label;
  });
  const paged = usePagedRows(sorted, ["section", "sections"], [wanted, kind, sort.current?.key, sort.current?.dir].join("|"), 50, false, useTabKey("sections-page"));
  const ticks = useTickedRows(paged.rows);
  const selectColumn: DataColumn<TableRow> = { key: "select", label: "Select", width: "nowrap", sortable: false, render: (row) => <TickRow name={row.label} ticked={ticks.ids.includes(row.id)} onToggle={() => ticks.toggle(row.id)} /> };
  const isNew = rows.length === 0;
  return (
    <>
      {isNew ? null : (
        <div className="tools">
          <SearchBox type="search" placeholder="Search sections" value={search} onChange={(event) => setSearch(event.target.value)} />
          <SegmentedControl label="Kind" items={KINDS} value={kind} onChange={setKind} />
        </div>
      )}
      {canDelete ? <GeneratedSelectAll ids={paged.rows.map((row) => row.id)} selected={ticks.ids} onChange={ticks.set} /> : null}
      <DataTable
        columns={canDelete ? [selectColumn, ...COLUMNS] : COLUMNS}
        rows={paged.rows}
        sort={sort}
        rowKey={(row) => row.id}
        rowHref={(row) => "/setup/sections/" + row.id}
        rowActions={canDelete ? (row) => <SectionMoreMenu sectionId={row.id} name={row.label} /> : undefined}
        emptyText={isNew ? "No sections yet" : "No sections found"}
        emptyHint={isNew ? "Add a part you use in more than one document, and any template can take it." : "Change the search or the kind to see more."}
        emptyAction={isNew && canCreate ? <AddSectionButton /> : undefined}
      />
      {paged.pager}
      {canDelete ? <MoveToBinBar kind="section" items={ticks.rows.map((row) => ({ id: row.id, name: row.label }))} onClear={ticks.clear} /> : null}
    </>
  );
}

"use client";

import { DataTable, Pill, SearchBox, SegmentedControl, useTableSort, type DataColumn } from "@/components/ui";
import { usePagedRows } from "@/components/ui/use-paged-rows";
import { useTabKey } from "@/components/ui/use-tab-key";
import { useTabMemory } from "@/components/ui/use-tab-memory";
import { SECTION_KINDS } from "@/lib/templates/library/section-kinds";
import { sectionStartLabel } from "@/lib/templates/library/section-start-label";
import type { SectionRow } from "../_lib/section-rows";
import { AddSectionButton } from "./AddSectionButton";
import { UsedInButton } from "./UsedInButton";

const COLUMNS: DataColumn<SectionRow>[] = [
  { key: "label", label: "Section", render: (row) => (row.isWord ? <><b>{row.label}</b> <Pill tone="amber">Word file</Pill></> : <b>{row.label}</b>) },
  { key: "kind", label: "Kind", render: (row) => SECTION_KINDS[row.kind].label },
  { key: "use", label: "Starts as", render: (row) => sectionStartLabel(row.use) },
  { key: "users", label: "Used in", render: (row) => <UsedInButton name={row.label} users={row.users} /> },
];

const KINDS = [{ value: "", label: "All" }, ...Object.entries(SECTION_KINDS).map(([value, { short }]) => ({ value, label: short }))];

// The section library: search on the left, the kind on the right. A row opens its section.
export function SectionsTable({ rows, canCreate }: { rows: SectionRow[]; canCreate: boolean }) {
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
  const isNew = rows.length === 0;
  return (
    <>
      {isNew ? null : (
        <div className="tools">
          <SearchBox type="search" placeholder="Search sections" value={search} onChange={(event) => setSearch(event.target.value)} />
          <SegmentedControl label="Kind" items={KINDS} value={kind} onChange={setKind} />
        </div>
      )}
      <DataTable
        columns={COLUMNS}
        rows={paged.rows}
        sort={sort}
        rowKey={(row) => row.id}
        rowHref={(row) => "/setup/sections/" + row.id}
        emptyText={isNew ? "No sections yet" : "No sections found"}
        emptyHint={isNew ? "Add a part you use in more than one document, and any template can take it." : "Change the search or the kind to see more."}
        emptyAction={isNew && canCreate ? <AddSectionButton /> : undefined}
      />
      {paged.pager}
    </>
  );
}

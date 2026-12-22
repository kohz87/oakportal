"use client";

import { useMemo } from "react";
import { usePagedRows } from "@/components/ui/use-paged-rows";
import { useTabKey } from "@/components/ui/use-tab-key";
import { useTabMemory } from "@/components/ui/use-tab-memory";
import { ChipGroup, DataTable, Pill, StatusPill, useTableSort, type ChipOption, type DataColumn } from "@/components/ui";
import { isCategoryCut } from "./is-category-cut";
import type { VaultRow } from "./to-vault-rows";

const COLUMNS: DataColumn<VaultRow>[] = [
  {
    key: "name",
    label: "Document",
    width: "grow",
    render: (row) => row.name,
    sub: (row) => row.source,
  },
  { key: "category", label: "Category", width: "nowrap" },
  { key: "date", label: "Date", width: "nowrap", sortValue: (row) => row.dateMs },
  { key: "status", label: "Status", width: "nowrap", render: (row) => (row.statusTone ? <Pill tone={row.statusTone}>{row.status}</Pill> : <StatusPill status={row.status} />) },
];

const SORT_KEYS = ["name", "category", "date", "status"];

export interface VaultDocumentsTableProps {
  rows: readonly VaultRow[];
  /** More vault files than were read. */
  vaultCut?: boolean;
  /** More generated documents than were read. */
  generatedCut?: boolean;
}

// The vault files and generated documents with category chips above them. The filter, the sort and the pages run here (the whole list is put in order, then cut into pages of 50), so no round trip is needed.
export function VaultDocumentsTable({ rows, vaultCut = false, generatedCut = false }: VaultDocumentsTableProps) {
  const [chosen, setCategory] = useTabMemory<string>(useTabKey("vault-category"), "all");
  const pageKey = useTabKey("vault-page");
  const options = useMemo<ChipOption[]>(() => {
    const categories = Array.from(new Set(rows.map((row) => row.category)));
    return [{ value: "all", label: "All" }, ...categories.map((value) => ({ value, label: value }))];
  }, [rows]);
  // A remembered category with no document left counts as All.
  const category = options.some((option) => option.value === chosen) ? chosen : "all";
  const inCategory = category === "all" ? rows : rows.filter((row) => row.category === category);
  const { rows: shown, sort } = useTableSort(inCategory, SORT_KEYS, (row, key) => (key === "date" ? row.dateMs : (row as unknown as Record<string, unknown>)[key]));
  const paged = usePagedRows(shown, ["document", "documents"], [category, sort.current?.key, sort.current?.dir].join("|"), 50, isCategoryCut(category, vaultCut, generatedCut), pageKey);
  return (
    <>
      <ChipGroup options={options} value={category} onChange={setCategory} label="Filter by category" />
      <DataTable
        columns={COLUMNS}
        rows={paged.rows}
        sort={sort}
        rowKey={(row) => row.id}
        rowHref={(row) => row.href}
        emptyText="No documents yet"
        emptyHint="Drop files above, or ask the client for them."
      />
      {paged.pager}
    </>
  );
}

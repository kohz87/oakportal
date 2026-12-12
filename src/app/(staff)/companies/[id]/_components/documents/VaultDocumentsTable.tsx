"use client";

import { useMemo, useState } from "react";
import { ChipGroup, DataTable, Pill, StatusPill, useTableSort, type ChipOption, type DataColumn } from "@/components/ui";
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
}

// The vault files and generated documents with category chips above them. The filter runs here, so no round trip is needed.
export function VaultDocumentsTable({ rows }: VaultDocumentsTableProps) {
  const [category, setCategory] = useState("all");
  const options = useMemo<ChipOption[]>(() => {
    const categories = Array.from(new Set(rows.map((row) => row.category)));
    return [{ value: "all", label: "All" }, ...categories.map((value) => ({ value, label: value }))];
  }, [rows]);
  const inCategory = category === "all" ? rows : rows.filter((row) => row.category === category);
  const { rows: shown, sort } = useTableSort(inCategory, SORT_KEYS, (row, key) => (key === "date" ? row.dateMs : (row as unknown as Record<string, unknown>)[key]));
  return (
    <>
      <ChipGroup options={options} value={category} onChange={setCategory} label="Filter by category" />
      <DataTable
        columns={COLUMNS}
        rows={shown}
        sort={sort}
        rowKey={(row) => row.id}
        rowHref={(row) => row.href}
        emptyText="No documents yet"
        emptyHint="Drop files above, or ask the client for them."
      />
    </>
  );
}

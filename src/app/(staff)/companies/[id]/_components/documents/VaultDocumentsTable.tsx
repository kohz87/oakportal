"use client";

import { useMemo, useState } from "react";
import { ChipGroup, DataTable, StatusPill, type ChipOption, type DataColumn } from "@/components/ui";
import type { VaultRow } from "./to-vault-rows";

const COLUMNS: DataColumn<VaultRow>[] = [
  {
    key: "name",
    label: "Document",
    width: "grow",
    render: (row) => (
      <>
        <b>{row.name}</b>
        <div className="mut">{row.source}</div>
      </>
    ),
  },
  { key: "category", label: "Category", width: "nowrap" },
  { key: "date", label: "Date", width: "nowrap" },
  { key: "status", label: "Status", width: "nowrap", render: (row) => <StatusPill status={row.status} /> },
];

export interface VaultDocumentsTableProps {
  rows: readonly VaultRow[];
}

// The vault files with category chips above them. The filter runs here, so no round trip is needed.
export function VaultDocumentsTable({ rows }: VaultDocumentsTableProps) {
  const [category, setCategory] = useState("all");
  const options = useMemo<ChipOption[]>(() => {
    const categories = Array.from(new Set(rows.map((row) => row.category)));
    return [{ value: "all", label: "All" }, ...categories.map((value) => ({ value, label: value }))];
  }, [rows]);
  const shown = category === "all" ? rows : rows.filter((row) => row.category === category);
  return (
    <>
      <ChipGroup options={options} value={category} onChange={setCategory} label="Filter by category" />
      <DataTable
        columns={COLUMNS}
        rows={shown}
        rowKey={(row) => row.id}
        rowHref={(row) => "/documents/vault/" + row.id}
        emptyText="No documents yet"
        emptyHint="Drop files above, or ask the client for them."
      />
    </>
  );
}

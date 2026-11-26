"use client";

import Link from "next/link";
import { useState } from "react";
import { DataTable, Pill, type DataColumn, ColumnsChooser } from "@/components/ui";
import { resolveVisibleColumns, type ColumnOption } from "@/components/ui/resolve-visible-columns";
import type { DeadlineTableRow } from "../_lib/to-table-row";

const COLUMNS: ColumnOption[] = [
  { key: "company", label: "Client", required: true },
  { key: "service", label: "Service" },
  { key: "deadline", label: "Deadline" },
  { key: "period", label: "Period" },
  { key: "due", label: "Due" },
  { key: "owner", label: "Owner" },
  { key: "responsibility", label: "Responsibility" },
  { key: "statusLabel", label: "Status", required: true },
];

const ALL_COLUMNS: DataColumn<DeadlineTableRow>[] = [
  { key: "company", label: "Client", render: (row) => <Link href={row.href} scroll={false}>{row.company}</Link> },
  { key: "service", label: "Service" },
  { key: "deadline", label: "Deadline" },
  { key: "period", label: "Period" },
  { key: "due", label: "Due", width: "nowrap" },
  { key: "owner", label: "Owner" },
  { key: "responsibility", label: "Responsibility" },
  { key: "statusLabel", label: "Status", width: "nowrap", render: (row) => <Pill tone={row.statusTone}>{row.statusLabel}</Pill> },
];

export function DeadlineTable({ rows }: { rows: DeadlineTableRow[] }) {
  const [chosen, setChosen] = useState<string[]>(COLUMNS.map((column) => column.key));
  const shown = resolveVisibleColumns(COLUMNS, chosen);
  const columns = ALL_COLUMNS.filter((column) => shown.includes(column.key));
  return (
    <section className="card">
      <div className="tools">
        <ColumnsChooser tableId="deadlines" columns={COLUMNS} value={chosen} onChange={setChosen} />
      </div>
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        emptyText="No deadlines match these filters"
        emptyHint="Change the filters, or clear the dates."
      />
    </section>
  );
}

"use client";

import { useState } from "react";
import { ButtonLink, DataTable, Pill, type DataColumn, ColumnsChooser } from "@/components/ui";
import { resolveVisibleColumns, type ColumnOption } from "@/components/ui/resolve-visible-columns";
import type { DeadlineTableRow } from "../_lib/to-table-row";

const COLUMNS: ColumnOption[] = [
  { key: "company", label: "Company", required: true },
  { key: "deadline", label: "Filing" },
  { key: "service", label: "Service" },
  { key: "period", label: "Period" },
  { key: "due", label: "Due" },
  { key: "owner", label: "Owner" },
  { key: "responsibility", label: "Responsibility" },
  { key: "statusLabel", label: "Status", required: true },
  { key: "action", label: "Action" },
];

// The mockup's six columns; Service, Owner and Responsibility stay available in the chooser.
const DEFAULT_KEYS = ["company", "deadline", "period", "due", "statusLabel", "action"];

const ALL_COLUMNS: DataColumn<DeadlineTableRow>[] = [
  { key: "company", label: "Company", render: (row) => <b>{row.company}</b> },
  { key: "deadline", label: "Filing" },
  { key: "service", label: "Service" },
  { key: "period", label: "Period" },
  { key: "due", label: "Due", width: "nowrap" },
  { key: "owner", label: "Owner" },
  { key: "responsibility", label: "Responsibility" },
  { key: "statusLabel", label: "Status", width: "nowrap", render: (row) => <Pill tone={row.statusTone}>{row.statusLabel}</Pill> },
  {
    key: "action",
    label: "Action",
    render: (row) =>
      row.status === "COMPLETED" ? (
        <span className="mut">Proof attached</span>
      ) : row.status === "OPEN" ? (
        <ButtonLink size="sm" href={row.href}>
          Record filing
        </ButtonLink>
      ) : (
        <span className="mut">—</span>
      ),
  },
];

export function DeadlineTable({ rows }: { rows: DeadlineTableRow[] }) {
  const [chosen, setChosen] = useState<string[]>(DEFAULT_KEYS);
  const shown = resolveVisibleColumns(COLUMNS, chosen);
  const columns = ALL_COLUMNS.filter((column) => shown.includes(column.key));
  return (
    <section className="card">
      <div className="tools">
        <div className="tools-r">
          <ColumnsChooser tableId="deadlines" columns={COLUMNS} value={chosen} onChange={setChosen} />
        </div>
      </div>
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={(row) => row.href}
        emptyText="No deadlines match these filters"
        emptyHint="Change the filters, or clear the dates."
      />
    </section>
  );
}

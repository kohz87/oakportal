import { ButtonLink, DataTable, Pill, type DataColumn } from "@/components/ui";
import type { DeadlineTableRow } from "../_lib/to-table-row";

const COLUMNS: DataColumn<DeadlineTableRow>[] = [
  { key: "company", label: "Company", render: (row) => <b>{row.company}</b> },
  { key: "deadline", label: "Filing" },
  {
    key: "period",
    label: "Period",
    render: (row) => (
      <>
        {row.period} {row.provisional ? <Pill tone="amber">Check this deadline</Pill> : null}
      </>
    ),
  },
  { key: "due", label: "Due", width: "nowrap" },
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

// The deadline table (mockup tools:false: no tools row, no column chooser).
export function DeadlineTable({ rows }: { rows: DeadlineTableRow[] }) {
  return (
    <section className="card">
      <DataTable
        columns={COLUMNS}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={(row) => row.href}
        emptyText="No deadlines match these filters"
        emptyHint="Change the filters, or clear the dates."
      />
    </section>
  );
}

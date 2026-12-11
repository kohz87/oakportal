import Link from "next/link";
import { ButtonLink, DataTable, EmptyClear, Pill, type DataColumn, type DataTableSort } from "@/components/ui";
import type { EmptyDescription } from "@/components/ui/describe-empty";
import type { DeadlineTableRow } from "../_lib/to-table-row";
import { CHECK_DEADLINE_HINT } from "../_lib/check-deadline-hint";

const COLUMNS: DataColumn<DeadlineTableRow>[] = [
  { key: "company", label: "Company", render: (row) => <b>{row.company}</b> },
  { key: "deadline", label: "Filing" },
  {
    key: "period",
    label: "Period",
    render: (row) => (
      <>
        {row.period} {row.provisional ? (
          <Link href={row.href} title={CHECK_DEADLINE_HINT}>
            <Pill tone="amber">Check this deadline</Pill>
          </Link>
        ) : null}
      </>
    ),
  },
  { key: "due", label: "Due", width: "nowrap" },
  { key: "status", label: "Status", width: "nowrap", render: (row) => <Pill tone={row.statusTone}>{row.statusLabel}</Pill> },
  {
    key: "action",
    label: "Action",
    sortable: false,
    render: (row) =>
      row.status === "COMPLETED" ? (
        <span className="mut">Proof attached</span>
      ) : row.status === "OPEN" ? (
        <>
          {row.next.kind === "monitor_external" ? <span className="mut">{row.next.label} </span> : null}
          <ButtonLink size="sm" href={row.href}>
            {row.next.kind === "monitor_external" ? "Open" : row.next.label}
          </ButtonLink>
        </>
      ) : (
        <span className="mut">—</span>
      ),
  },
];

// The deadline table (mockup tools:false: no tools row, no column chooser).
export function DeadlineTable({ rows, sort, empty, clearHref }: { rows: DeadlineTableRow[]; sort: DataTableSort; empty: EmptyDescription; clearHref: string }) {
  return (
    <section className="card">
      <DataTable
        columns={COLUMNS}
        rows={rows}
        sort={sort}
        rowKey={(row) => row.id}
        rowHref={(row) => row.href}
        emptyText={empty.title}
        emptyHint={empty.hint}
        emptyAction={<EmptyClear empty={empty} href={clearHref} />}
      />
    </section>
  );
}

import Link from "next/link";
import { Fragment } from "react";
import { Card, EmptyState } from "@/components/ui";
import { formatDate } from "@/lib/time/format";
import type { getDeadlineMatrix } from "@/server/deadlines/get-deadline-matrix";
import type { MatrixCellStatus } from "@/server/deadlines/matrix-cell-status";
import { deadlineHref } from "../_lib/deadline-href";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";

type MatrixData = Awaited<ReturnType<typeof getDeadlineMatrix>>;

const STATUS_LABEL: Record<MatrixCellStatus, string> = { overdue: "Overdue", due_soon: "Due soon", upcoming: "Upcoming", filed: "Filed" };
const STATUS_TONE: Record<MatrixCellStatus, { background: string; color: string }> = {
  overdue: { background: "var(--redBg)", color: "var(--red)" },
  due_soon: { background: "var(--amberBg)", color: "var(--amber)" },
  upcoming: { background: "var(--blueBg)", color: "var(--blue)" },
  filed: { background: "var(--oakSoft)", color: "var(--oakDeep)" },
};

// Clients down, filing types across. Each cell shows the next open due date and its status; a cell opens that deadline.
export function DeadlineMatrixView({ data, search }: { data: MatrixData; search: DeadlineSearch }) {
  if (data.companies.length === 0) {
    return <EmptyState title="No deadlines yet" description="Deadlines appear here once a client has a service with deadline rules." />;
  }
  const columns = "minmax(140px,1.3fr) repeat(" + String(data.columns.length) + ", minmax(0,1fr))";
  return (
    <Card title="Matrix" subtitle="Clients down, filing types across. The next open due date for each; filed when nothing is open.">
      {data.truncated ? <p className="mut">Only the first 5,000 deadlines are counted.</p> : null}
      <div className="matrix" style={{ gridTemplateColumns: columns }}>
        <span className="mut">Client</span>
        {data.columns.map((column) => (
          <span key={column.key} className="mut">{column.name}</span>
        ))}
        {data.companies.map((company) => (
          <Fragment key={company.id}>
            <Link href={"/companies/" + company.id} scroll={false}>{company.name}</Link>
            {data.columns.map((column) => {
              const cell = data.cells[company.id]?.[column.key];
              if (!cell) {
                return <span key={column.key} className="mx-cell" style={{ background: "var(--bg)", color: "var(--faint)" }}>No record</span>;
              }
              const href = deadlineHref(search, { view: "table", companyId: company.id, from: undefined, to: undefined, status: undefined, page: 1, deadline: cell.deadlineId });
              return (
                <Link key={column.key} href={href} scroll={false} className="mx-cell" style={STATUS_TONE[cell.status]}>
                  {formatDate(new Date(cell.dueDay + "T00:00:00Z"))}
                  <span>{STATUS_LABEL[cell.status] + (cell.servicePaused ? " (paused)" : "")}</span>
                </Link>
              );
            })}
          </Fragment>
        ))}
      </div>
    </Card>
  );
}

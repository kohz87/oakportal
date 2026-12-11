import { shortCompanyName } from "@/lib/labels/short-company-name";
import Link from "next/link";
import { Fragment } from "react";
import { EmptyClear, EmptyState } from "@/components/ui";
import type { EmptyDescription } from "@/components/ui/describe-empty";
import { formatDate } from "@/lib/time/format";
import type { getDeadlineMatrix } from "@/server/deadlines/get-deadline-matrix";
import { deadlineHref } from "../_lib/deadline-href";
import { matrixCellView } from "../_lib/matrix-cell-view";
import { filingOrder } from "../_lib/filing-order";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";
import { shortFilingLabel } from "../_lib/short-filing-label";

type MatrixData = Awaited<ReturnType<typeof getDeadlineMatrix>>;

// Clients down, filing types (ECI, Form C, AGM, AR) across. Each cell shows its status, then the next open due date;
// a cell opens that deadline's drawer without leaving the matrix.
export function DeadlineMatrixView({ data, search, empty, clearHref }: { data: MatrixData; search: DeadlineSearch; empty: EmptyDescription; clearHref: string }) {
  if (data.companies.length === 0) {
    return <EmptyState title={empty.title} description={empty.hint} action={<EmptyClear empty={empty} href={clearHref} />} />;
  }
  const columns = [...data.columns].sort((a, b) => filingOrder(a.key) - filingOrder(b.key) || a.name.localeCompare(b.name));
  // A tile, the date check or an owner narrows which deadlines are loaded, so "more" then counts only those.
  const narrowed = Boolean(search.overdue || search.unconfirmed || search.pending || search.check || search.ownerId);
  const columnClass = "mx-" + String(Math.min(Math.max(columns.length, 1), 10));
  return (
    <section className="card">
      {data.truncated ? <p className="foot-note">Only the first 5,000 deadlines are counted.</p> : null}
      <div className={"matrix " + columnClass}>
        <span className="mx-h mx-first">Company</span>
        {columns.map((column) => (
          <span key={column.key} className="mx-h" title={column.name}>
            {shortFilingLabel(column.key, column.name)}
          </span>
        ))}
        {data.companies.map((company) => (
          <Fragment key={company.id}>
            <Link href={"/companies/" + company.id} className="mx-co">{shortCompanyName(company.name)}</Link>
            {columns.map((column) => {
              const cell = data.cells[company.id]?.[column.key];
              if (!cell) {
                return <span key={column.key} className="mx-cell none">—</span>;
              }
              const view = matrixCellView(cell, narrowed);
              return (
                <Link key={column.key} href={deadlineHref(search, { deadline: cell.deadlineId })} scroll={false} className={"mx-cell " + view.tone}>
                  {view.label + (cell.servicePaused ? " (paused)" : "")}
                  <span>{formatDate(new Date(cell.dueDay + "T00:00:00Z"))}</span>
                  {view.more ? <span>{view.more}</span> : null}
                </Link>
              );
            })}
          </Fragment>
        ))}
      </div>
    </section>
  );
}

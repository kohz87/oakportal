import type { listDeadlines } from "@/server/deadlines/list-deadlines";
import { toDeadlineTableRow, type DeadlineListRow } from "../_lib/to-table-row";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";
import { DeadlinePager } from "./DeadlinePager";
import { DeadlineTable } from "./DeadlineTable";

type ListData = Awaited<ReturnType<typeof listDeadlines>>;

// The table view: one page of deadlines, each row linking to its drawer.
export function DeadlineTableView({ data, search }: { data: ListData; search: DeadlineSearch }) {
  const rows = data.rows.map((row) => toDeadlineTableRow(row as DeadlineListRow, search));
  return (
    <>
      <DeadlineTable rows={rows} />
      <DeadlinePager search={search} page={data.page} totalPages={data.totalPages} />
    </>
  );
}

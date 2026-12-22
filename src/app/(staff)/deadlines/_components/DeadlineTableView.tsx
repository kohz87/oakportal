import { Pager } from "@/components/ui/Pager";
import type { EmptyDescription } from "@/components/ui/describe-empty";
import type { listDeadlines } from "@/server/deadlines/list-deadlines";
import { deadlineHref } from "../_lib/deadline-href";
import { toDeadlineTableRow, type DeadlineListRow } from "../_lib/to-table-row";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";
import { DeadlineTable } from "./DeadlineTable";

type ListData = Awaited<ReturnType<typeof listDeadlines>>;

// The table view: one page of deadlines, each row linking to its drawer. The headers sort the whole list (the server cuts the pages),
// and the pager and row links keep the order.
export function DeadlineTableView({ data, search, empty, clearHref }: { data: ListData; search: DeadlineSearch; empty: EmptyDescription; clearHref: string }) {
  const rows = data.rows.map((row) => toDeadlineTableRow(row as DeadlineListRow, search));
  const baseHref = deadlineHref(search, { sort: undefined, page: 1, deadline: undefined });
  return (
    <DeadlineTable rows={rows} sort={{ current: search.sort, baseHref, presorted: true }} empty={empty} clearHref={clearHref}>
      {data.capped ? <p className="foot-note">Showing the first {data.total.toLocaleString("en-SG")} deadlines.</p> : null}
      <Pager page={data.page} pageSize={data.limit} total={data.total} baseHref={deadlineHref(search, { page: 1 })} noun={["deadline", "deadlines"]} scroll={false} />
    </DeadlineTable>
  );
}

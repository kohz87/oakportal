import { Stat, StatRow } from "@/components/ui";
import { deadlineHref } from "../_lib/deadline-href";
import type { DeadlineSearch, DeadlineStatus } from "../_lib/parse-deadline-search";

export type DeadlineStats = { overdue: number; open: number; completed: number };

// Four counts across all deadlines. Each tile opens the table view with the matching status.
export function DeadlineStatRow({ stats, search }: { stats: DeadlineStats; search: DeadlineSearch }) {
  const pending = Math.max(0, stats.open - stats.overdue);
  const tableFor = (status: DeadlineStatus) => deadlineHref(search, { view: "table", status, page: 1, deadline: undefined });
  return (
    <StatRow min={200}>
      <Stat label="Overdue" value={stats.overdue} sub="Open and past due" color="var(--red)" href={tableFor("OPEN")} />
      <Stat label="Pending filing" value={pending} sub="Open, due later" hero href={tableFor("OPEN")} />
      <Stat label="Filed" value={stats.completed} sub="Closed with proof" href={tableFor("COMPLETED")} />
    </StatRow>
  );
}

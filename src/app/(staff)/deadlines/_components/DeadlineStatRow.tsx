import { Stat, StatRow } from "@/components/ui";
import { sgToday } from "@/lib/deadlines/sg-today";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { deadlineHref } from "../_lib/deadline-href";
import type { DeadlineSearch, DeadlineStatus } from "../_lib/parse-deadline-search";

export type DeadlineStats = { overdue: number; open: number; completed: number };

// Three counts across all deadlines. Each tile opens the table view with the matching filter:
// Overdue is open and past due, Pending filing is open and due today or later, Filed is closed.
export function DeadlineStatRow({ stats, search }: { stats: DeadlineStats; search: DeadlineSearch }) {
  const pending = Math.max(0, stats.open - stats.overdue);
  const reset = { view: "table", page: 1, deadline: undefined, from: undefined, to: undefined, overdue: undefined } as const;
  const tableFor = (status: DeadlineStatus) => deadlineHref(search, { ...reset, status });
  const overdueHref = deadlineHref(search, { ...reset, status: "OPEN", overdue: true });
  const pendingHref = deadlineHref(search, { ...reset, status: "OPEN", from: storedDayKey(sgToday()) });
  return (
    <StatRow min={200}>
      <Stat label="Overdue" value={stats.overdue} sub="Open and past due" tone="red" href={overdueHref} />
      <Stat label="Pending filing" value={pending} sub="Open, due later" href={pendingHref} />
      <Stat label="Filed" value={stats.completed} sub="Closed with proof" href={tableFor("COMPLETED")} />
    </StatRow>
  );
}

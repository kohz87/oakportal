import { Stat, StatRow } from "@/components/ui";
import { sgToday } from "@/lib/deadlines/sg-today";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { deadlineHref } from "../_lib/deadline-href";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";
import { statTileView, type StatTile } from "../_lib/stat-tile-view";

export type DeadlineStats = { overdue: number; open: number; completed: number; unconfirmed: number };

// Four counts across all deadlines (mockup: Overdue, Pending filing, To be confirmed, Filed). Each tile filters the current view
// in place and shows as selected while that filter is on; the same tile again clears it. A view that cannot apply a tile's
// filters (see statTileView) switches to the table instead.
export function DeadlineStatRow({ stats, search }: { stats: DeadlineStats; search: DeadlineSearch }) {
  const pending = Math.max(0, stats.open - stats.overdue - stats.unconfirmed);
  const today = storedDayKey(sgToday());
  const reset = { page: 1, deadline: undefined, from: undefined, to: undefined, overdue: undefined, unconfirmed: undefined, status: undefined } as const;
  const overdueOn = search.overdue === true;
  const pendingOn = search.status === "OPEN" && search.from === today && !search.overdue && !search.unconfirmed;
  const tbcOn = search.unconfirmed === true;
  const filedOn = search.status === "COMPLETED";
  const hrefFor = (on: boolean, tile: StatTile, changes: Parameters<typeof deadlineHref>[1]) =>
    deadlineHref(search, on ? reset : { ...reset, ...changes, view: statTileView(search.view, tile) });
  return (
    <StatRow min={160}>
      <Stat label="Overdue" value={stats.overdue} sub="Needs filing now" tone="red" on={overdueOn} href={hrefFor(overdueOn, "overdue", { status: "OPEN", overdue: true })} />
      <Stat label="Pending filing" value={pending} sub="Due within the cycle" hero on={pendingOn} href={hrefFor(pendingOn, "pending", { status: "OPEN", from: today })} />
      <Stat label="To be confirmed" value={stats.unconfirmed} sub="Dates from year end" tone="blue" on={tbcOn} href={hrefFor(tbcOn, "unconfirmed", { unconfirmed: true })} />
      <Stat label="Filed" value={stats.completed} sub="Each with proof attached" on={filedOn} href={hrefFor(filedOn, "filed", { status: "COMPLETED" })} />
    </StatRow>
  );
}

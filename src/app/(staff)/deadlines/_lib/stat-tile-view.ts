import type { DeadlineView } from "./parse-deadline-search";

export type StatTile = "overdue" | "unconfirmed" | "pending" | "filed";

// The view a stat tile opens in. A tile filters the current view in place only when that view applies all of its filters;
// otherwise it opens the table, which does. Overdue, Pending filing and To be confirmed work in every view. Filed needs a status
// filter (the workload view always shows open deadlines only).
export function statTileView(current: DeadlineView, tile: StatTile): DeadlineView {
  if (tile === "filed" && current === "workload") return "table";
  return current;
}

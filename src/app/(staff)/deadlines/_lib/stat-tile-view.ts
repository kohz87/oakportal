import type { DeadlineView } from "./parse-deadline-search";

export type StatTile = "overdue" | "unconfirmed" | "pending" | "filed";

// The view a stat tile opens in. A tile filters the current view in place only when that view applies all of its filters;
// otherwise it opens the table, which does. Overdue and to-be-confirmed work in every view. Pending filing needs a date
// range (table and calendar; the matrix and workload take none). Filed needs a status filter (the workload view always shows open
// deadlines only).
export function statTileView(current: DeadlineView, tile: StatTile): DeadlineView {
  if (tile === "overdue" || tile === "unconfirmed") return current;
  if (tile === "pending") return current === "table" || current === "calendar" ? current : "table";
  return current === "workload" ? "table" : current;
}

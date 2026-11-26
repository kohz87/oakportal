import { DEADLINE_STATUSES } from "@/server/deadlines/schemas";
import { first } from "./first-search-value";
import { dayKey } from "./read-day-key";

export const DEADLINE_VIEWS = ["matrix", "table", "calendar", "workload"] as const;
export type DeadlineView = (typeof DEADLINE_VIEWS)[number];
export type DeadlineStatus = (typeof DEADLINE_STATUSES)[number];

export type DeadlineSearch = {
  view: DeadlineView;
  status?: DeadlineStatus;
  companyId?: string;
  ownerId?: string;
  from?: string;
  to?: string;
  // Only open deadlines that are past due (the Overdue tile).
  overdue?: boolean;
  page: number;
  deadline?: string;
};

export type RawSearch = Record<string, string | string[] | undefined>;

// Reads the URL search params into a safe shape. Unknown or malformed values are dropped before any service sees them.
export function parseDeadlineSearch(raw: RawSearch): DeadlineSearch {
  const view = first(raw.view) ?? "";
  const status = first(raw.status) ?? "";
  const page = Number.parseInt(first(raw.page) ?? "1", 10);
  let from = dayKey(raw.from);
  let to = dayKey(raw.to);
  if (from && to && from > to) {
    from = undefined;
    to = undefined;
  }
  return {
    view: (DEADLINE_VIEWS as readonly string[]).includes(view) ? (view as DeadlineView) : "matrix",
    status: (DEADLINE_STATUSES as readonly string[]).includes(status) ? (status as DeadlineStatus) : undefined,
    companyId: first(raw.companyId),
    ownerId: first(raw.ownerId),
    from,
    to,
    overdue: first(raw.overdue) === "1" ? true : undefined,
    page: Number.isFinite(page) && page >= 1 ? Math.min(page, 10000) : 1,
    deadline: first(raw.deadline),
  };
}

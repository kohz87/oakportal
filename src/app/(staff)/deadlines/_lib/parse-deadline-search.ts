import { readSort } from "@/lib/sort/read-sort";
import type { SortState } from "@/lib/sort/sort-types";
import { dateRangeMessage } from "@/lib/validation/date-range-message";
import { DEADLINE_SORT_KEYS } from "@/server/deadlines/deadline-sort-keys";
import { DEADLINE_STATUSES } from "@/server/deadlines/schemas";
import { first } from "./first-search-value";
import { readRules } from "./read-rules";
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
  // The dates as typed when To is before From. They are not applied; the page says why and the fields keep what was typed.
  reversedRange?: { from: string; to: string };
  // Only open deadlines that are past due (the Overdue tile).
  overdue?: boolean;
  // Open deadlines still to be confirmed (the To be confirmed tile).
  unconfirmed?: boolean;
  // Open deadlines not yet late whose date is settled (the Pending filing tile).
  pending?: boolean;
  // Every open deadline whose date needs checking, late or not (the Date to check filter).
  check?: boolean;
  // Filing types picked with the chips, by rule code.
  rules?: string[];
  // The calendar's month ("YYYY-MM"); the current month when left out.
  month?: string;
  // The table's column order, from ?sort= and ?dir=.
  sort?: SortState;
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
  let reversedRange: DeadlineSearch["reversedRange"];
  if (from && to && dateRangeMessage(from, to)) {
    reversedRange = { from, to };
    from = undefined;
    to = undefined;
  }
  const check = first(raw.check) === "1" ? true : undefined;
  return {
    view: (DEADLINE_VIEWS as readonly string[]).includes(view) ? (view as DeadlineView) : "matrix",
    status: (DEADLINE_STATUSES as readonly string[]).includes(status) ? (status as DeadlineStatus) : undefined,
    companyId: first(raw.companyId),
    ownerId: first(raw.ownerId),
    from,
    to,
    reversedRange,
    overdue: first(raw.overdue) === "1" ? true : undefined,
    unconfirmed: first(raw.unconfirmed) === "1" ? true : undefined,
    // Pending filing means the date is settled, so it can never overlap Date to check; the check wins.
    pending: first(raw.pending) === "1" && !check ? true : undefined,
    check,
    rules: readRules(first(raw.rules)),
    month: /^\d{4}-(0[1-9]|1[0-2])$/.test(first(raw.month) ?? "") ? first(raw.month) : undefined,
    sort: readSort(raw, DEADLINE_SORT_KEYS),
    page: Number.isFinite(page) && page >= 1 ? Math.min(page, 10000) : 1,
    deadline: first(raw.deadline),
  };
}

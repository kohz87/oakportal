import Link from "next/link";
import { deadlineHref } from "../_lib/deadline-href";
import { monthLabel } from "../_lib/month-label";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";
import { shiftMonth } from "../_lib/shift-month";

export interface DeadlineCalendarNavProps {
  search: DeadlineSearch;
  /** The month on show ("YYYY-MM"). */
  month: string;
  /** The current month; its link leaves the month out of the address. */
  todayMonth: string;
}

// Previous month, the month on show, next month, and a way back to this month. The month is in the address, so a month can be shared.
export function DeadlineCalendarNav({ search, month, todayMonth }: DeadlineCalendarNavProps) {
  const to = (key: string) => deadlineHref(search, { view: "calendar", month: key === todayMonth ? undefined : key, page: 1, deadline: undefined });
  return (
    <nav className="tools cal-nav" aria-label="Calendar month">
      <Link className="btn sm" href={to(shiftMonth(month, -1))} scroll={false}>Previous month</Link>
      <b aria-live="polite">{monthLabel(month)}</b>
      <Link className="btn sm" href={to(shiftMonth(month, 1))} scroll={false}>Next month</Link>
      {month !== todayMonth ? <Link className="btn sm" href={to(todayMonth)} scroll={false}>This month</Link> : null}
    </nav>
  );
}

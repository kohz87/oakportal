import Link from "next/link";
import { Card } from "@/components/ui";
import type { CalendarDay } from "@/server/deadlines/group-deadline-calendar";
import { deadlineHref } from "../_lib/deadline-href";
import { monthGrid } from "../_lib/month-grid";
import { monthLabel } from "../_lib/month-label";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";
import { CalendarChip } from "./CalendarChip";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const CHIPS_PER_DAY = 2;

export interface DeadlineCalendarViewProps {
  data: { days: CalendarDay[]; truncated: boolean };
  months: string[];
  search: DeadlineSearch;
  /** Public holidays of the business calendar, by day key. */
  holidays: ReadonlyMap<string, string>;
  todayKey: string;
  /** The month links above already name the one month on show, so its card does not repeat it. */
  monthInNav?: boolean;
}

// One month card per month. A day shows up to two filing chips and "+N more"; a day with one deadline opens its drawer,
// a day with more opens the table for that day. Holidays are shaded and named (the name wraps, and is also the day's hover text); today is outlined.
export function DeadlineCalendarView({ data, months, search, holidays, todayKey, monthInNav = false }: DeadlineCalendarViewProps) {
  const byDay = new Map(data.days.map((entry) => [entry.day, entry]));
  return (
    <div className="grid min-420">
      {data.truncated ? <p className="foot-note">Only the first 5,000 deadlines in this range are counted.</p> : null}
      {months.map((month) => (
        <Card key={month} title={monthInNav ? "Singapore business calendar" : monthLabel(month)} subtitle={monthInNav ? undefined : "Singapore business calendar"}>
          <div className="cal-grid">
            {WEEKDAYS.map((weekday) => (
              <span key={weekday} className="cal-wd">{weekday}</span>
            ))}
            {monthGrid(month).map((cell, index) => {
              if (!cell) return <span key={"pad-" + month + "-" + String(index)} />;
              const entry = byDay.get(cell.day);
              const holiday = holidays.get(cell.day);
              const href = entry
                ? entry.ids.length === 1
                  ? deadlineHref(search, { view: "calendar", deadline: entry.ids[0] })
                  : deadlineHref(search, { view: "table", from: cell.day, to: cell.day, page: 1, deadline: undefined })
                : null;
              const body = (
                <>
                  <span className="cal-n">{Number(cell.day.slice(8, 10))}</span>
                  {holiday ? <span className="cal-hol">{holiday}</span> : null}
                  {entry?.items.slice(0, CHIPS_PER_DAY).map((item) => (
                    <CalendarChip key={item.id} item={item} day={cell.day} todayKey={todayKey} />
                  ))}
                  {entry ? <span className="cal-count">
                      <span aria-hidden="true">{entry.items.length}</span>
                      <span className="sr-only"> {entry.items.length === 1 ? "1 deadline" : String(entry.items.length) + " deadlines"}</span>
                    </span> : null}
                  {entry && entry.items.length > CHIPS_PER_DAY ? (
                    <span className="cal-more">+{entry.items.length - CHIPS_PER_DAY}<span className="cal-more-w"> more</span></span>
                  ) : null}
                </>
              );
              const isToday = cell.day === todayKey;
              const dayClass = "cal-day" + (holiday ? " hol" : "") + (isToday ? " today" : "");
              const dayTitle = [isToday ? "Today" : "", holiday ?? ""].filter(Boolean).join(": ") || undefined;
              const current = isToday ? ("date" as const) : undefined;
              return href ? (
                <Link key={cell.day} href={href} scroll={false} className={dayClass} title={dayTitle} aria-current={current}>{body}</Link>
              ) : (
                <div key={cell.day} className={dayClass} title={dayTitle} aria-current={current}>{body}</div>
              );
            })}
          </div>
        </Card>
      ))}
    </div>
  );
}

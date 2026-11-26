import Link from "next/link";
import type { CSSProperties } from "react";
import { Card } from "@/components/ui";
import type { CalendarDay } from "@/server/deadlines/group-deadline-calendar";
import { deadlineHref } from "../_lib/deadline-href";
import { monthGrid } from "../_lib/month-grid";
import { monthLabel } from "../_lib/month-label";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export interface DeadlineCalendarViewProps {
  data: { days: CalendarDay[]; truncated: boolean };
  months: string[];
  search: DeadlineSearch;
}

// One month card per month. A day with one deadline opens its drawer; a day with more opens the table for that day.
export function DeadlineCalendarView({ data, months, search }: DeadlineCalendarViewProps) {
  const byDay = new Map(data.days.map((entry) => [entry.day, entry]));
  return (
    <div className="grid" style={{ "--min": "420px" } as CSSProperties}>
      {data.truncated ? <p className="mut">Only the first 5,000 deadlines in this range are counted.</p> : null}
      {months.map((month) => (
        <Card key={month} title={monthLabel(month)} subtitle="Due dates, Singapore business calendar">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 4, padding: "0 16px 16px" }}>
            {WEEKDAYS.map((weekday) => (
              <span key={weekday} className="mut">{weekday}</span>
            ))}
            {monthGrid(month).map((cell, index) => {
              if (!cell) return <span key={"pad-" + month + "-" + String(index)} />;
              const entry = byDay.get(cell.day);
              const href = entry
                ? entry.ids.length === 1
                  ? deadlineHref(search, { view: "calendar", deadline: entry.ids[0] })
                  : deadlineHref(search, { view: "table", from: cell.day, to: cell.day, page: 1, deadline: undefined })
                : null;
              const body = (
                <>
                  <span style={{ fontSize: 12, fontWeight: 700 }}>{Number(cell.day.slice(8, 10))}</span>
                  {entry ? (
                    <span style={{ fontSize: 11 }}>
                      {entry.total} due, {entry.open} open
                    </span>
                  ) : null}
                </>
              );
              const style = {
                minHeight: 56,
                padding: 4,
                borderRadius: 8,
                display: "flex",
                flexDirection: "column" as const,
                gap: 2,
                background: entry && entry.open > 0 ? "var(--amberBg)" : "var(--bg)",
                color: entry && entry.open > 0 ? "var(--amber)" : "var(--ink)",
              };
              return href ? (
                <Link key={cell.day} href={href} scroll={false} style={style}>{body}</Link>
              ) : (
                <div key={cell.day} style={style}>{body}</div>
              );
            })}
          </div>
        </Card>
      ))}
    </div>
  );
}

import { Card, EmptyState } from "@/components/ui";
import type { CalendarHolidayDto } from "@/server/calendar/to-calendar-holiday-dto";
import { AddHolidayDialog } from "./AddHolidayDialog";
import { HolidayRow } from "./HolidayRow";
import { YearChips } from "./YearChips";

export interface HolidayListProps {
  calendarId: string;
  years: readonly number[];
  year: number | undefined;
  holidays: readonly CalendarHolidayDto[];
}

// Named holidays of one year, with the add control and the other years in a "…" menu.
export function HolidayList({ calendarId, years, year, holidays }: HolidayListProps) {
  const title = year === undefined ? "Named holidays" : "Named holidays, " + year;
  const count = holidays.length === 1 ? "1 day" : holidays.length + " days";
  return (
    <Card
      className="hol-card"
      title={title}
      subtitle={count}
      actions={
        <span className="acts">
          <AddHolidayDialog calendarId={calendarId} />
          {years.length > 0 ? <YearChips calendarId={calendarId} years={years} selected={year} /> : null}
        </span>
      }
    >
      {holidays.length === 0 ? (
        <EmptyState title="No holidays in this year" description="Import the Singapore public holidays, or add one by hand." />
      ) : (
        <div className="grid hol-grid">
          {holidays.map((holiday) => (
            <HolidayRow key={holiday.id} calendarId={calendarId} holiday={holiday} />
          ))}
        </div>
      )}
    </Card>
  );
}

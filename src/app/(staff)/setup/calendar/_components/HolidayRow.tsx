import { Pill } from "@/components/ui";
import type { CalendarHolidayDto } from "@/server/calendar/to-calendar-holiday-dto";
import { holidayDayLabel } from "../_lib/holiday-day-label";
import { RemoveHolidayButton } from "./RemoveHolidayButton";

export interface HolidayRowProps {
  calendarId: string;
  holiday: CalendarHolidayDto;
}

// One holiday (mockup): the date in bold, the name beneath it, a MOM pill. Remove shows on hover or focus.
export function HolidayRow({ calendarId, holiday }: HolidayRowProps) {
  return (
    <div className="li hol-row">
      <span className="a">
        <b>{holidayDayLabel(holiday.date)}</b>
        <span>{holiday.name}</span>
      </span>
      <span className="hol-end">
        {holiday.sourceType === "EXTERNAL" ? <Pill tone="blue">MOM</Pill> : <Pill tone="grey">Added by hand</Pill>}
        <span className="hol-remove">
          <RemoveHolidayButton calendarId={calendarId} date={holiday.date} name={holiday.name} />
        </span>
      </span>
    </div>
  );
}

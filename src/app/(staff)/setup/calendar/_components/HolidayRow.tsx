import { Pill } from "@/components/ui";
import type { CalendarHolidayDto } from "@/server/calendar/to-calendar-holiday-dto";
import { holidayDayLabel } from "../_lib/holiday-day-label";
import { RemoveHolidayButton } from "./RemoveHolidayButton";

export interface HolidayRowProps {
  calendarId: string;
  holiday: CalendarHolidayDto;
}

// One holiday: its name, its day, where it came from, and a remove control.
export function HolidayRow({ calendarId, holiday }: HolidayRowProps) {
  return (
    <div className="li svc-row">
      <span className="a">
        <b>{holiday.name}</b>
        <span>{holidayDayLabel(holiday.date)}</span>
      </span>
      <span className="svc-inline">
        {holiday.sourceType === "EXTERNAL" ? <Pill tone="blue">MOM</Pill> : <Pill tone="grey">Added by hand</Pill>}
        <RemoveHolidayButton calendarId={calendarId} date={holiday.date} name={holiday.name} />
      </span>
    </div>
  );
}

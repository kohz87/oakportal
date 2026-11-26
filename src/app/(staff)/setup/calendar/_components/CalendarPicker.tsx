import Link from "next/link";
import type { CalendarDto } from "@/server/calendar/to-calendar-dto";
import { calendarHref } from "../_lib/calendar-href";

export interface CalendarPickerProps {
  calendars: readonly Pick<CalendarDto, "id" | "name">[];
  selectedId: string;
}

// Switches between business calendars. Each choice is a link, so the page stays on the server.
export function CalendarPicker({ calendars, selectedId }: CalendarPickerProps) {
  return (
    <div className="chips" role="group" aria-label="Business calendar">
      {calendars.map((calendar) => (
        <Link
          key={calendar.id}
          href={calendarHref(calendar.id)}
          className={calendar.id === selectedId ? "chip on" : "chip"}
          aria-current={calendar.id === selectedId ? "page" : undefined}
        >
          {calendar.name}
        </Link>
      ))}
    </div>
  );
}

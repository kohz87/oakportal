import { calendarOfPath } from "./calendar-of-path";
import type { HeldEvent } from "./script-fake-calendar";

// Whether an event is in the calendar a request names. An event with no calendarId shows in every calendar.
export function eventInCalendar(event: HeldEvent, path: string): boolean {
  return event.calendarId === undefined || event.calendarId === calendarOfPath(path);
}

import type { Ctx } from "@/lib/ctx/types";
import { AppError } from "@/lib/errors";
import { getCalendar } from "@/server/calendar/get-calendar";
import { listCalendars } from "@/server/calendar/list-calendars";

// Holiday names by day key from the workspace's first business calendar. Someone without calendar access, or a workspace
// with no calendar, gets no holidays marked.
export async function loadHolidayNames(ctx: Ctx): Promise<Map<string, string>> {
  try {
    const { calendars } = await listCalendars(ctx);
    const first = calendars[0];
    if (!first) return new Map();
    const calendar = await getCalendar(ctx, { calendarId: first.id });
    return new Map(calendar.holidays.map((holiday) => [holiday.date, holiday.name]));
  } catch (err) {
    if (err instanceof AppError) return new Map();
    throw err;
  }
}

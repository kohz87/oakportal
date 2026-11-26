import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { toCalendarDto, type CalendarDto } from "./to-calendar-dto";

// Reads a calendar with its active holidays as separate queries (scoped queries cannot include relations).
export async function loadCalendarDto(ctx: Ctx, calendarId: string): Promise<CalendarDto> {
  const scoped = getScopedDb(ctx);
  const calendar = await scoped.businessCalendar.findFirst({ where: { id: calendarId } });
  if (!calendar) throw new NotFoundError("Business calendar not found.");
  const holidays = await scoped.businessHoliday.findMany({
    where: { calendarId, isActive: true },
    orderBy: { date: "asc" },
  });
  return toCalendarDto(calendar, holidays);
}

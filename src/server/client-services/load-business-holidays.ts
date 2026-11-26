import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { toSgMidnight } from "@/server/deadlines/to-sg-midnight";

export type HolidayCalendar = { calendarId: string | null; revision: number | null; holidays: Date[] };

// The active business calendar and its holidays, as Singapore midnights for the date engine.
export async function loadBusinessHolidays(ctx: Ctx): Promise<HolidayCalendar> {
  const scoped = getScopedDb(ctx);
  const calendar = await scoped.businessCalendar.findFirst({
    where: { isActive: true, archivedAt: null },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: { id: true, revision: true },
  });
  if (!calendar) return { calendarId: null, revision: null, holidays: [] };
  const rows = await scoped.businessHoliday.findMany({
    where: { calendarId: calendar.id, isActive: true },
    select: { date: true },
  });
  return { calendarId: calendar.id, revision: calendar.revision, holidays: rows.map((r) => toSgMidnight(r.date)) };
}

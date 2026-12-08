import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The calendar id kept from an earlier run, or null (first run, or a restore emptied the table).
export async function loadRememberedCalendarId(ctx: Ctx, connectorId: string): Promise<string | null> {
  const row = await getScopedDb(ctx).firmCalendar.findFirst({ where: { connectorId }, select: { calendarId: true } });
  return row?.calendarId ?? null;
}

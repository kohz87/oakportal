import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { listCalendarsSchema } from "./schemas";
import { toCalendarDto } from "./to-calendar-dto";

// Calendars in the workspace, without holidays (use getCalendar for those).
export async function listCalendars(ctx: Ctx, input: unknown = {}) {
  const { includeArchived } = parseOrThrow(listCalendarsSchema, input);
  await requirePermission(ctx, "calendar", "read");
  const rows = await getScopedDb(ctx).businessCalendar.findMany({
    where: includeArchived ? {} : { archivedAt: null },
    orderBy: { name: "asc" },
  });
  return { calendars: rows.map((row) => toCalendarDto(row)), total: rows.length };
}

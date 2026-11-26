import type { Prisma } from "@/generated/prisma/client";
import { triggerDeadlineReconcile } from "@/server/client-services/trigger-deadline-reconcile";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { removeHolidaySchema } from "./schemas";
import { loadCalendarDto } from "./load-calendar-dto";
import { proposeCalendarWrite } from "./propose-calendar-write";

// Removes a holiday softly (isActive false), so a later import does not bring back a day a person removed.
export async function removeHoliday(ctx: Ctx, input: unknown) {
  const { calendarId, date } = parseOrThrow(removeHolidaySchema, input);
  await requirePermission(ctx, "calendar", "update");
  if (ctx.actor === "agent") {
    return proposeCalendarWrite(ctx, { operation: "calendar.removeHoliday", input: { calendarId, date } } as Prisma.InputJsonObject, "Drafted by " + (ctx.actorName ?? "agent") + ": remove holiday on " + date);
  }
  const day = dayKeyToDbDate(date);
  await getScopedDb(ctx).$transaction(async (tx) => {
    const holiday = await tx.businessHoliday.findFirst({ where: { calendarId, date: day, isActive: true } });
    if (!holiday) throw new NotFoundError("No holiday on that date in this calendar.");
    await tx.businessHoliday.update({ where: { id: holiday.id }, data: { isActive: false } });
    await tx.businessCalendar.update({ where: { id: calendarId }, data: { revision: { increment: 1 } } });
    await writeAudit(tx, ctx, {
      action: "HOLIDAY_REMOVED",
      resource: "calendar",
      resourceId: holiday.id,
      summary: "Removed holiday " + holiday.name + " on " + date,
      before: { date, name: holiday.name, sourceType: holiday.sourceType },
    });
  });
  await triggerDeadlineReconcile(ctx.workspaceId);
  return loadCalendarDto(ctx, calendarId);
}

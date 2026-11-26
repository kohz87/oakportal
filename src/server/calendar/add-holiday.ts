import type { Prisma } from "@/generated/prisma/client";
import { triggerDeadlineReconcile } from "@/server/client-services/trigger-deadline-reconcile";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { addHolidaySchema } from "./schemas";
import { proposeCalendarWrite } from "./propose-calendar-write";
import { loadCalendarDto } from "./load-calendar-dto";

// Adds a manual holiday. A soft-removed row for the same day is revived, because (calendarId, date) is unique.
export async function addHoliday(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(addHolidaySchema, input);
  await requirePermission(ctx, "calendar", "update");
  if (ctx.actor === "agent") {
    return proposeCalendarWrite(
      ctx,
      { operation: "calendar.addHoliday", input: data } as Prisma.InputJsonObject,
      "Drafted by " + (ctx.actorName ?? "agent") + ": add holiday " + data.name + " on " + data.date,
    );
  }
  const date = dayKeyToDbDate(data.date);
  const description = data.description ?? null;
  await getScopedDb(ctx).$transaction(async (tx) => {
    const calendar = await tx.businessCalendar.findFirst({ where: { id: data.calendarId } });
    if (!calendar) throw new NotFoundError("Business calendar not found.");
    const existing = await tx.businessHoliday.findFirst({ where: { calendarId: data.calendarId, date } });
    if (existing?.isActive) throw new ConflictError("That date is already a holiday in this calendar.");
    const values = { name: data.name, description, isActive: true, sourceType: "MANUAL" as const, sourceProvider: null, sourceDatasetId: null, sourceRecordKey: null, sourceDataAsOf: null, sourceImportedAt: null };
    const row = existing
      ? await tx.businessHoliday.update({ where: { id: existing.id }, data: values })
      : await tx.businessHoliday.create({ data: { ...values, workspaceId: ctx.workspaceId, calendarId: data.calendarId, date } });
    await tx.businessCalendar.update({ where: { id: data.calendarId }, data: { revision: { increment: 1 } } });
    await writeAudit(tx, ctx, {
      action: "HOLIDAY_ADDED",
      resource: "calendar",
      resourceId: row.id,
      summary: "Added holiday " + data.name + " on " + data.date + " to " + calendar.name,
      after: { date: data.date, name: data.name } as Prisma.InputJsonObject,
    });
  });
  await triggerDeadlineReconcile(ctx.workspaceId);
  return loadCalendarDto(ctx, data.calendarId);
}

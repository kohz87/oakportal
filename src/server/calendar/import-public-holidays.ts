import type { Prisma } from "@/generated/prisma/client";
import { triggerDeadlineReconcile } from "@/server/client-services/trigger-deadline-reconcile";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { SG_PUBLIC_HOLIDAYS, SG_PUBLIC_HOLIDAYS_SOURCE_AS_OF } from "@/lib/deadlines/sg-public-holidays";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { importPublicHolidaysSchema } from "./schemas";
import { loadCalendarDto } from "./load-calendar-dto";
import { proposeCalendarWrite } from "./propose-calendar-write";

// Neutral label: the id is not verified as the data.gov.sg MOM holidays dataset.
const SOURCE_DATASET_ID = "MOM public holidays page";

// Loads the Singapore public holidays from the built-in MOM list. EXTERNAL rows follow the list; MANUAL rows and days a person removed are never changed.
export async function importPublicHolidays(ctx: Ctx, input: unknown) {
  const { calendarId } = parseOrThrow(importPublicHolidaysSchema, input);
  await requirePermission(ctx, "calendar", "update");
  if (ctx.actor === "agent") {
    return proposeCalendarWrite(ctx, { operation: "calendar.importPublicHolidays", input: { calendarId } } as Prisma.InputJsonObject, "Drafted by " + (ctx.actorName ?? "agent") + ": import Singapore public holidays");
  }
  const counts = await getScopedDb(ctx).$transaction(async (tx) => {
    const calendar = await tx.businessCalendar.findFirst({ where: { id: calendarId } });
    if (!calendar) throw new NotFoundError("Business calendar not found.");
    if (calendar.jurisdictionCode !== "SG") {
      throw new ValidationError("Public holidays are only imported into Singapore calendars.");
    }
    const dates = SG_PUBLIC_HOLIDAYS.map((holiday) => dayKeyToDbDate(holiday.date));
    const existing = await tx.businessHoliday.findMany({ where: { calendarId, date: { in: dates } } });
    const byDay = new Map(existing.map((row) => [storedDayKey(row.date), row]));
    const tally = { added: 0, updated: 0, unchanged: 0, kept: 0 };
    for (const holiday of SG_PUBLIC_HOLIDAYS) {
      const row = byDay.get(holiday.date);
      const external = {
        name: holiday.name,
        isActive: true,
        sourceType: "EXTERNAL" as const,
        sourceProvider: "DATA_GOV_SG_MOM" as const,
        sourceDatasetId: SOURCE_DATASET_ID,
        sourceRecordKey: holiday.date,
        sourceDataAsOf: SG_PUBLIC_HOLIDAYS_SOURCE_AS_OF,
        sourceImportedAt: new Date(),
      };
      if (!row) {
        await tx.businessHoliday.create({ data: { ...external, workspaceId: ctx.workspaceId, calendarId, date: dayKeyToDbDate(holiday.date) } });
        tally.added += 1;
      } else if (row.sourceType === "MANUAL" || !row.isActive) {
        tally.kept += 1;
      } else if (row.sourceType === "EXTERNAL" && row.name === holiday.name) {
        tally.unchanged += 1;
      } else {
        await tx.businessHoliday.update({ where: { id: row.id }, data: external });
        tally.updated += 1;
      }
    }
    if (tally.added + tally.updated > 0) {
      await tx.businessCalendar.update({ where: { id: calendarId }, data: { revision: { increment: 1 } } });
    }
    await writeAudit(tx, ctx, {
      action: "PUBLIC_HOLIDAYS_IMPORTED",
      resource: "calendar",
      resourceId: calendarId,
      summary: "Imported Singapore public holidays into " + calendar.name,
      after: { ...tally },
    });
    return tally;
  });
  if (counts.added + counts.updated > 0) await triggerDeadlineReconcile(ctx.workspaceId);
  return { ...counts, calendar: await loadCalendarDto(ctx, calendarId) };
}

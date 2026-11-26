import type { Prisma } from "@/generated/prisma/client";
import { triggerDeadlineReconcile } from "@/server/client-services/trigger-deadline-reconcile";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { updateCalendarSchema } from "./schemas";
import { proposeCalendarWrite } from "./propose-calendar-write";
import { loadCalendarDto } from "./load-calendar-dto";

// Changes name, weekend days or active flag. A change to weekend days bumps the revision, because ServiceCycle rows snapshot it.
export async function updateCalendar(ctx: Ctx, input: unknown) {
  const { calendarId, ...patch } = parseOrThrow(updateCalendarSchema, input);
  await requirePermission(ctx, "calendar", "update");
  if (ctx.actor === "agent") {
    return proposeCalendarWrite(
      ctx,
      { operation: "calendar.update", calendarId, input: patch } as Prisma.InputJsonObject,
      "Drafted by " + (ctx.actorName ?? "agent") + ": update business calendar " + calendarId,
    );
  }
  try {
    await getScopedDb(ctx).$transaction(async (tx) => {
      const before = await tx.businessCalendar.findFirst({ where: { id: calendarId } });
      if (!before) throw new NotFoundError("Business calendar not found.");
      const weekendChanged =
        patch.weekendDays !== undefined &&
        [...before.weekendDays].sort().join() !== [...patch.weekendDays].sort().join();
      const after = await tx.businessCalendar.update({
        where: { id: calendarId },
        data: { ...patch, ...(weekendChanged ? { revision: { increment: 1 } } : {}) },
      });
      await writeAudit(tx, ctx, {
        action: "CALENDAR_UPDATED",
        resource: "calendar",
        resourceId: calendarId,
        summary: "Updated business calendar " + after.name,
        before: { name: before.name, weekendDays: before.weekendDays, isActive: before.isActive },
        after: { name: after.name, weekendDays: after.weekendDays, isActive: after.isActive },
      });
    });
    await triggerDeadlineReconcile(ctx.workspaceId);
    return loadCalendarDto(ctx, calendarId);
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") {
      throw new ConflictError("A business calendar with this name already exists.");
    }
    throw err;
  }
}

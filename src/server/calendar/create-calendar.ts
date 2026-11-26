import type { Prisma } from "@/generated/prisma/client";
import { triggerDeadlineReconcile } from "@/server/client-services/trigger-deadline-reconcile";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { createCalendarSchema } from "./schemas";
import { proposeCalendarWrite } from "./propose-calendar-write";
import { loadCalendarDto } from "./load-calendar-dto";

// Creates a business calendar. Singapore is the only jurisdiction for now.
export async function createCalendar(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(createCalendarSchema, input);
  await requirePermission(ctx, "calendar", "create");
  if (ctx.actor === "agent") {
    return proposeCalendarWrite(
      ctx,
      { operation: "calendar.create", input: data } as Prisma.InputJsonObject,
      "Drafted by " + (ctx.actorName ?? "agent") + ": create business calendar " + data.name,
    );
  }
  try {
    const row = await getScopedDb(ctx).$transaction(async (tx) => {
      const created = await tx.businessCalendar.create({
        data: { ...data, workspaceId: ctx.workspaceId },
      });
      await writeAudit(tx, ctx, {
        action: "CALENDAR_CREATED",
        resource: "calendar",
        resourceId: created.id,
        summary: "Created business calendar " + created.name,
        after: { name: created.name, weekendDays: created.weekendDays },
      });
      return created;
    });
    await triggerDeadlineReconcile(ctx.workspaceId);
    return loadCalendarDto(ctx, row.id);
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") {
      throw new ConflictError("A business calendar with this name already exists.");
    }
    throw err;
  }
}

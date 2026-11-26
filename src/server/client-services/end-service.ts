import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { proposeServiceChange } from "./propose-service-change";
import { endServiceSchema } from "./schemas";

// Ends a service on an end date. Open occurrences due after that date are cancelled in the same transaction.
export async function endService(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(endServiceSchema, input);
  await requirePermission(ctx, "services", "update");
  const scoped = getScopedDb(ctx);
  const service = await scoped.clientService.findFirst({ where: { id: data.clientServiceId, deletedAt: null } });
  if (!service) throw new NotFoundError("Service not found.");
  if (service.status === "ENDED") throw new ConflictError("This service has already ended.");
  if (data.endDate < service.startDate) {
    throw new ValidationError("End date is before the start date.", { endDate: ["Must be on or after the start date."] });
  }
  if (ctx.actor === "agent") {
    return proposeServiceChange(
      ctx,
      "services",
      { operation: "END_SERVICE", clientServiceId: service.id, endDate: data.endDate.toISOString(), reason: data.reason ?? null },
      "Drafted by " + (ctx.actorName ?? "agent") + ": end " + service.serviceName,
    );
  }
  return scoped.$transaction(async (tx) => {
    const row = await tx.clientService.update({
      where: { id: service.id },
      data: { status: "ENDED", endDate: data.endDate },
    });
    const cancelled = await tx.deadlineOccurrence.updateMany({
      where: { clientServiceId: service.id, status: "OPEN", operativeDueDate: { gt: data.endDate } },
      data: {
        status: "CANCELLED",
        cancelledAt: new Date(),
        cancelledById: ctx.userId,
        cancellationReason: data.reason ?? "Service ended on " + data.endDate.toISOString().slice(0, 10),
      },
    });
    await writeAudit(tx, ctx, {
      action: "CLIENT_SERVICE_ENDED",
      resource: "services",
      resourceId: service.id,
      summary: "Ended " + service.serviceName + "; cancelled " + cancelled.count + " open deadlines",
      before: { status: service.status, endDate: service.endDate },
      after: { status: row.status, endDate: row.endDate, cancelledCount: cancelled.count },
    });
    return { service: row, cancelledCount: cancelled.count };
  });
}

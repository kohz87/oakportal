import { writeAudit } from "@/lib/audit/write-audit";
import { countNoun } from "@/lib/labels/count-noun";
import type { Ctx } from "@/lib/ctx/types";
import type { getScopedDb } from "@/lib/db/scoped";

type ScopedTx = Parameters<Parameters<ReturnType<typeof getScopedDb>["$transaction"]>[0]>[0];

export type EndableService = { id: string; serviceName: string; status: "ACTIVE" | "PAUSED" | "ENDED"; endDate: Date | null };

// Ends a service inside the caller's transaction and cancels its open deadlines due after the end date. The checks
// (permission, not already ended, end date not before the start) are the caller's. Used by endService and by
// terminateAgreement, which ends every service of an agreement in one transaction.
export async function endServiceInTx(
  tx: ScopedTx,
  ctx: Ctx,
  service: EndableService,
  endDate: Date,
  reason: string | null,
) {
  const row = await tx.clientService.update({
    where: { id: service.id },
    data: { status: "ENDED", endDate },
  });
  const cancelled = await tx.deadlineOccurrence.updateMany({
    where: { clientServiceId: service.id, status: "OPEN", operativeDueDate: { gt: endDate } },
    data: {
      status: "CANCELLED",
      cancelledAt: new Date(),
      cancelledById: ctx.userId,
      cancellationReason: reason ?? "Service ended on " + endDate.toISOString().slice(0, 10),
    },
  });
  await writeAudit(tx, ctx, {
    action: "CLIENT_SERVICE_ENDED",
    resource: "services",
    resourceId: service.id,
    summary: "Ended " + service.serviceName + "; cancelled " + countNoun(cancelled.count, "open deadline"),
    before: { status: service.status, endDate: service.endDate },
    after: { status: row.status, endDate: row.endDate, cancelledCount: cancelled.count },
  });
  return { service: row, cancelledCount: cancelled.count };
}

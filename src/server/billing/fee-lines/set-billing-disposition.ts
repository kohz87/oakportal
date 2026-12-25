import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { POSTPAID_GENERATION_PREFIX } from "../billing-constants";
import { NOT_REQUIRED_REASON } from "../generate/cancellation-reasons";
import { lockPostpaidBilling } from "../generate/lock-postpaid-billing";
import { reopenPostpaidOccurrences } from "../generate/reopen-postpaid-occurrences";
import { assertPersonCtx } from "../assert-person-ctx";
import { setBillingDispositionSchema } from "../schemas";

// Marks a service "Billing not required" (with a reason kept on the service and in the audit log), or takes that back:
// the service returns to configured when it has an active fee line, otherwise to waiting for its billing review.
export async function setBillingDisposition(ctx: Ctx, input: unknown): Promise<void> {
  assertPersonCtx(ctx);
  await requirePermission(ctx, "billing", "update");
  const data = parseOrThrow(setBillingDispositionSchema, input);
  await getScopedDb(ctx).$transaction(async (tx) => {
    await lockPostpaidBilling(tx, ctx.workspaceId);
    const service = await tx.clientService.findFirst({
      where: { id: data.clientServiceId, deletedAt: null },
      select: { id: true, serviceName: true, billingDisposition: true, billingNotRequiredReason: true },
    });
    if (!service) throw new NotFoundError("Client service not found.");
    let next: "NOT_REQUIRED" | "CONFIGURED" | "UNREVIEWED";
    if (data.disposition === "NOT_REQUIRED") next = "NOT_REQUIRED";
    else {
      const lines = await tx.clientServiceFeeLine.count({ where: { clientServiceId: service.id, isActive: true, deletedAt: null } });
      next = lines > 0 ? "CONFIGURED" : "UNREVIEWED";
    }
    const reason = data.disposition === "NOT_REQUIRED" ? data.reason : null;
    await tx.clientService.update({ where: { id: service.id }, data: { billingDisposition: next, billingNotRequiredReason: reason } });
    // Open postpaid rows not yet earned stop with the service; Review again brings back the ones this step cancelled.
    let cancelledRows = 0;
    let reopenedRows = 0;
    if (next === "NOT_REQUIRED") {
      const now = new Date();
      cancelledRows = (await tx.billingOccurrence.updateMany({
        where: {
          clientServiceId: service.id, status: "OPEN", dateOverridden: false, valueOverridden: false,
          generationKey: { startsWith: POSTPAID_GENERATION_PREFIX }, operativeExpectedDate: { gte: dayKeyToDbDate(singaporeDayKey(now)) },
        },
        data: { status: "CANCELLED", cancelledAt: now, cancellationReason: NOT_REQUIRED_REASON },
      })).count;
    } else {
      reopenedRows = await reopenPostpaidOccurrences(tx, service.id);
    }
    await writeAudit(tx, ctx, {
      action: "SERVICE_BILLING_DISPOSITION_SET",
      resource: "billing",
      resourceId: service.id,
      summary: next === "NOT_REQUIRED" ? "Marked " + service.serviceName + " as billing not required: " + reason : "Billing review reopened for " + service.serviceName,
      before: { billingDisposition: service.billingDisposition, reason: service.billingNotRequiredReason },
      after: { billingDisposition: next, reason, cancelledPostpaidRows: cancelledRows, reopenedPostpaidRows: reopenedRows },
    });
  });
}

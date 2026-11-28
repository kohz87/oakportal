import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonCtx } from "../assert-person-ctx";
import { setBillingDispositionSchema } from "../schemas";

// Marks a service "Billing not required" (with a reason kept on the service and in the audit log), or takes that back:
// the service returns to configured when it has an active fee line, otherwise to waiting for its billing review.
export async function setBillingDisposition(ctx: Ctx, input: unknown): Promise<void> {
  assertPersonCtx(ctx);
  await requirePermission(ctx, "billing", "update");
  const data = parseOrThrow(setBillingDispositionSchema, input);
  await getScopedDb(ctx).$transaction(async (tx) => {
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
    await writeAudit(tx, ctx, {
      action: "SERVICE_BILLING_DISPOSITION_SET",
      resource: "billing",
      resourceId: service.id,
      summary: next === "NOT_REQUIRED" ? "Marked " + service.serviceName + " as billing not required: " + reason : "Billing review reopened for " + service.serviceName,
      before: { billingDisposition: service.billingDisposition, reason: service.billingNotRequiredReason },
      after: { billingDisposition: next, reason },
    });
  });
}

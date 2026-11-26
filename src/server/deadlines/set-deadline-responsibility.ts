import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { proposeServiceChange } from "@/server/client-services/propose-service-change";
import { findDeadlineOrThrow } from "./find-deadline-or-throw";
import { setResponsibilitySchema } from "./schemas";

// Records who files this deadline. Staff choice, so the source is STAFF and the confirmer and time are kept.
export async function setDeadlineResponsibility(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(setResponsibilitySchema, input);
  await requirePermission(ctx, "deadlines", "update");
  const scoped = getScopedDb(ctx);
  const before = await findDeadlineOrThrow(scoped, data.deadlineId);
  if (data.deliveryClientServiceId) {
    const service = await scoped.clientService.findFirst({
      where: { id: data.deliveryClientServiceId, companyId: before.companyId, deletedAt: null },
      select: { id: true },
    });
    if (!service) {
      throw new ValidationError("Delivering service not found.", { deliveryClientServiceId: ["No such service."] });
    }
  }
  if (ctx.actor === "agent") {
    return proposeServiceChange(
      ctx,
      "deadlines",
      { operation: "SET_RESPONSIBILITY", ...data },
      "Drafted by " + (ctx.actorName ?? "agent") + ": set filing responsibility for " + before.milestoneKey + " deadline",
    );
  }
  return scoped.$transaction(async (tx) => {
    const now = new Date();
    const row = await tx.deadlineOccurrence.update({
      where: { id: before.id },
      data: {
        filingResponsibility: data.filingResponsibility,
        responsibilitySource: "STAFF",
        filingProviderName: data.filingProviderName ?? null,
        deliveryClientServiceId: data.deliveryClientServiceId ?? null,
        responsibilityConfirmedAt: now,
        responsibilityConfirmedById: ctx.userId,
      },
    });
    await writeAudit(tx, ctx, {
      action: "DEADLINE_RESPONSIBILITY_SET",
      resource: "deadlines",
      resourceId: row.id,
      summary: "Set filing responsibility of " + row.milestoneKey + " deadline to " + data.filingResponsibility,
      before: { filingResponsibility: before.filingResponsibility },
      after: { filingResponsibility: row.filingResponsibility },
    });
    return row;
  });
}

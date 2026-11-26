import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { triggerDeadlineReconcile } from "@/server/client-services/trigger-deadline-reconcile";
import { assertAgreementDraft } from "./assert-agreement-draft";
import { createAgreementService } from "./create-agreement-service";
import { rulesForVariants } from "./rules-for-variants";
import { loadAgreementRow } from "./load-agreement-row";
import { viewProblems } from "./agreement-problems";
import { toAgreementView } from "./to-agreement-view";
import { agreementRefSchema } from "./schemas";

export type ActivationSource = "MANUAL" | "ESIGNING";

// Turns a draft agreement into live services: one client service per item and covered company, with the item's
// fee lines copied and the variant's deadline rules started. All in one transaction, so a failure leaves the draft
// as it was. Deadlines are re-planned afterwards. Activating an effective agreement again does nothing.
export async function activateAgreement(
  ctx: Ctx,
  input: unknown,
  source: ActivationSource = "MANUAL",
): Promise<{ agreementId: string; clientServiceIds: string[]; alreadyActive: boolean }> {
  const data = parseOrThrow(agreementRefSchema, input);
  await requirePermission(ctx, "billing", "update");
  await requirePermission(ctx, "services", "create");
  const scoped = getScopedDb(ctx);
  const agreement = await loadAgreementRow(ctx, data.agreementId);
  if (!agreement) throw new NotFoundError("Agreement not found.");
  if (agreement.status === "EFFECTIVE") {
    return { agreementId: agreement.id, clientServiceIds: [], alreadyActive: true };
  }
  assertAgreementDraft(agreement);
  const problems = viewProblems(toAgreementView(agreement));
  if (problems.length > 0) {
    throw new ValidationError("Finish the agreement before activating it.", { agreement: problems });
  }

  const rulesByVariant = await rulesForVariants(ctx, agreement.items.map((item) => item.serviceVariantId));
  const clientServiceIds: string[] = [];
  const now = new Date();
  await scoped.$transaction(async (tx) => {
    const claimed = await tx.serviceAgreement.updateMany({
      where: { id: agreement.id, status: "DRAFT", activationStatus: { in: ["NOT_READY", "FAILED_RETRYABLE"] } },
      data: { activationStatus: "PROCESSING", activationSource: source, activationClaimedAt: now, activationAttemptCount: { increment: 1 } },
    });
    if (claimed.count !== 1) throw new ConflictError("This agreement is already being activated.");
    for (const item of agreement.items) {
      for (const link of item.entityLinks) {
        const companyId = link.agreementEntity.companyId;
        const entityId = agreement.entities.find((entity) => entity.companyId === companyId)?.id;
        if (!entityId) throw new ValidationError("A company on this service is not on the agreement.");
        const serviceId = await createAgreementService(tx, ctx, {
          agreementId: agreement.id,
          item,
          companyId,
          rules: rulesByVariant.get(item.serviceVariantId) ?? [],
          fees: item.feeLines
            .filter((fee) => fee.agreementEntity.companyId === companyId)
            .map((fee) => ({
              id: fee.id,
              description: fee.description,
              amountCents: fee.amountCents,
              currency: fee.currency,
              billingFrequency: fee.billingFrequency,
              customFrequencyLabel: fee.customFrequencyLabel,
              billingStartDate: fee.billingStartDate,
              billingTiming: fee.billingTiming,
              postpaidTrigger: fee.postpaidTrigger,
              tieredPricing: fee.tieredPricing,
              isIncluded: fee.isIncluded,
              displayOrder: fee.displayOrder,
            })),
        });
        clientServiceIds.push(serviceId);
      }
    }
    await tx.serviceAgreement.update({
      where: { id: agreement.id },
      data: {
        status: "EFFECTIVE",
        activationStatus: "COMPLETED",
        activatedAt: now,
        signedAt: source === "ESIGNING" ? now : agreement.signedAt,
      },
    });
    await writeAudit(tx, ctx, {
      action: "SERVICE_AGREEMENT_ACTIVATED",
      resource: "billing",
      resourceId: agreement.id,
      summary: "Activated the service agreement (" + clientServiceIds.length + " services, " + source.toLowerCase() + ")",
      after: { status: "EFFECTIVE", clientServices: clientServiceIds.length },
    });
  });
  for (const clientServiceId of clientServiceIds) {
    await triggerDeadlineReconcile(ctx.workspaceId, { clientServiceId });
  }
  return { agreementId: agreement.id, clientServiceIds, alreadyActive: false };
}

import { writeAudit } from "@/lib/audit/write-audit";
import { countNoun } from "@/lib/labels/count-noun";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { triggerDeadlineReconcile } from "@/server/client-services/trigger-deadline-reconcile";
import { assertAgreementDraft } from "./assert-agreement-draft";
import { assertNoSigningInProgress } from "./assert-no-signing-in-progress";
import { createAgreementService } from "./create-agreement-service";
import { findCompletedSigning } from "./find-completed-signing";
import { planLetterFilingOnActivation } from "./plan-letter-filing-on-activation";
import { rulesForVariants } from "./rules-for-variants";
import { loadAgreementRow } from "./load-agreement-row";
import { viewProblems } from "./agreement-problems";
import { toAgreementView } from "./to-agreement-view";
import { activateAgreementSchema } from "./schemas";

export type ActivationSource = "MANUAL" | "ESIGNING";

// Turns a draft agreement into live services: one client service per item and covered company, with the item's
// fee lines copied and the variant's deadline rules started. All in one transaction, so a failure leaves the draft
// as it was. Deadlines are re-planned afterwards. Activating an effective agreement again does nothing.
// By hand (MANUAL) it needs a signed-in person, is refused while the letter is out for signing, and finalises a rendered
// draft letter. The e-signing hook (a system ctx) skips those three. A hand activation after an envelope holding the letter
// was completed after the letter's last unlock (the retry when activation after signing failed) counts as signed in signedAt and the audit.
// A hand activation with no completed signing needs a reason, recorded with the person on the agreement and in the audit.
export async function activateAgreement(
  ctx: Ctx,
  input: unknown,
  source: ActivationSource = "MANUAL",
): Promise<{ agreementId: string; clientServiceIds: string[]; alreadyActive: boolean }> {
  const data = parseOrThrow(activateAgreementSchema, input);
  if (ctx.actor === "agent") throw new PermissionError("Only a signed-in person can activate an agreement.");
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

  const signing = source === "MANUAL" ? await findCompletedSigning(ctx, agreement.generatedDocumentId) : null;
  let letterFiling: Awaited<ReturnType<typeof planLetterFilingOnActivation>> = null;
  if (source === "MANUAL") {
    await assertNoSigningInProgress(ctx, agreement.generatedDocumentId);
    if (!signing && (data.reason?.length ?? 0) < 3) {
      throw new ValidationError("Give a reason for activating without signing.", { reason: ["Give a reason (at least 3 characters)."] });
    }
    if (agreement.generatedDocument.status === "DRAFT" && agreement.generatedDocument.pdfFileId) {
      await finaliseGeneratedDocument(ctx, { documentId: agreement.generatedDocumentId });
    } else if (agreement.generatedDocument.status === "FINALIZED") {
      // Finalised only to go for signing and never signed here: filed now, as a finalised document.
      letterFiling = await planLetterFilingOnActivation(ctx, agreement.generatedDocumentId);
    }
  }

  // Kept only for an unsigned hand activation; a reason sent with a signed one is ignored.
  const reason = source === "MANUAL" && !signing ? data.reason : undefined;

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
        activationLastError: null,
        activatedAt: now,
        signedAt: source === "ESIGNING" ? now : signing ? (signing.completedAt ?? now) : agreement.signedAt,
        ...(reason ? { activationReason: reason, activationRequestedById: ctx.userId } : {}),
      },
    });
    const how = source === "ESIGNING" ? "esigning" : signing ? "after signing" : "manual";
    await writeAudit(tx, ctx, {
      action: "SERVICE_AGREEMENT_ACTIVATED",
      resource: "billing",
      resourceId: agreement.id,
      summary: "Activated the service agreement (" + countNoun(clientServiceIds.length, "service") + ", " + how + ")" + (reason ? ": " + reason : ""),
      after: {
        status: "EFFECTIVE",
        clientServices: clientServiceIds.length,
        ...(reason ? { activationReason: reason, activationRequestedById: ctx.userId } : {}),
      },
    });
  });
  // Queued only after the activation has committed, so a failure here (the connector or company gone since it was planned) can never undo the activation.
  if (letterFiling) {
    try {
      await scoped.$transaction(async (tx) => {
        const queued = await tx.esigningSharePointFiling.createMany({ data: [letterFiling], skipDuplicates: true });
        if (queued.count === 0) return;
        await writeAudit(tx, ctx, {
          action: "ESIGNING_SHAREPOINT_FILING_QUEUED",
          resource: "generation",
          resourceId: agreement.generatedDocumentId,
          summary: "Queued the finalised letter of the service agreement for SharePoint, as the agreement was activated",
          after: { agreementId: agreement.id },
        });
      });
    } catch (err) {
      logUnexpectedError("Queueing the SharePoint filing of an activated letter failed", err);
    }
  }
  for (const clientServiceId of clientServiceIds) {
    await triggerDeadlineReconcile(ctx.workspaceId, { clientServiceId });
  }
  return { agreementId: agreement.id, clientServiceIds, alreadyActive: false };
}

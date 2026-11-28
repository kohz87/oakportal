import { Prisma, type BillingFrequency, type BillingTiming, type ServiceCadence } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { newId } from "@/lib/ids/new-id";
import type { ClientRuleRowDraft } from "@/server/client-services/build-client-rule-row";
import type { ScopedTx } from "@/lib/db/scoped-types";

export type ActivationItem = {
  id: string;
  serviceVariantId: string;
  familyNameSnapshot: string;
  variantNameSnapshot: string;
  serviceCadence: ServiceCadence;
  customCadenceLabel: string | null;
  startDate: Date;
  endDate: Date | null;
  fieldValues: unknown;
};

export type ActivationFee = {
  id: string;
  description: string;
  amountCents: bigint;
  currency: string;
  billingFrequency: BillingFrequency;
  customFrequencyLabel: string | null;
  billingStartDate: Date | null;
  billingTiming: BillingTiming;
  postpaidTrigger: string | null;
  tieredPricing: Prisma.JsonValue | null;
  isIncluded: boolean;
  displayOrder: number;
};

// Starts (or links) the client service for one item and one company inside the activation transaction, then copies the
// item's fee lines for that company onto it. A service of the same variant that is already active for the company is
// linked rather than duplicated (it keeps its own fee lines, so nothing bills twice); one that belongs to another
// agreement is a conflict. A new service with fees starts as CONFIGURED so coverage does not flag it as unreviewed.
export async function createAgreementService(
  tx: ScopedTx,
  ctx: Ctx,
  input: {
    agreementId: string;
    item: ActivationItem;
    companyId: string;
    rules: ClientRuleRowDraft[];
    fees: ActivationFee[];
  },
): Promise<string> {
  const { item, companyId } = input;
  const existing = await tx.clientService.findFirst({
    where: { companyId, serviceVariantId: item.serviceVariantId, deletedAt: null, status: { not: "ENDED" } },
    select: { id: true, agreementItemId: true },
  });
  if (existing?.agreementItemId && existing.agreementItemId !== item.id) {
    throw new ConflictError("This company already has an active " + item.variantNameSnapshot + " service from another agreement.");
  }
  let serviceId: string;
  if (existing) {
    serviceId = existing.id;
    await tx.clientService.update({
      where: { id: existing.id },
      data: { source: "AGREEMENT", agreementId: input.agreementId, agreementItemId: item.id },
    });
  } else {
    serviceId = newId();
    await tx.clientService.create({
      data: {
        id: serviceId,
        workspaceId: ctx.workspaceId,
        companyId,
        source: "AGREEMENT",
        agreementId: input.agreementId,
        agreementItemId: item.id,
        serviceVariantId: item.serviceVariantId,
        familyName: item.familyNameSnapshot,
        serviceName: item.variantNameSnapshot,
        status: "ACTIVE",
        serviceCadence: item.serviceCadence,
        customCadenceLabel: item.customCadenceLabel,
        startDate: item.startDate,
        endDate: item.endDate,
        fieldValues: (item.fieldValues ?? {}) as Prisma.InputJsonValue,
        billingDisposition: input.fees.length > 0 ? "CONFIGURED" : "UNREVIEWED",
      },
    });
    if (input.rules.length > 0) {
      await tx.clientServiceDeadlineRule.createMany({
        data: input.rules.map((row) => ({
          ...row,
          workspaceId: ctx.workspaceId,
          clientServiceId: serviceId,
          updatedById: ctx.userId,
        })),
      });
    }
  }
  if (!existing && input.fees.length > 0) {
    await tx.clientServiceFeeLine.createMany({
      skipDuplicates: true,
      data: input.fees.map((fee) => ({
        workspaceId: ctx.workspaceId,
        clientServiceId: serviceId,
        sourceAgreementFeeLineId: fee.id,
        description: fee.description,
        amountCents: fee.amountCents,
        currency: fee.currency,
        billingFrequency: fee.billingFrequency,
        customFrequencyLabel: fee.customFrequencyLabel,
        // Postpaid lines are raised by their filing, so they carry no schedule start.
        billingStartDate: fee.billingTiming === "PREPAID" ? fee.billingStartDate : null,
        billingTiming: fee.billingTiming,
        postpaidTrigger: fee.billingTiming === "POSTPAID" ? fee.postpaidTrigger : null,
        tieredPricing: fee.tieredPricing === null ? Prisma.DbNull : (fee.tieredPricing as Prisma.InputJsonValue),
        isIncluded: fee.isIncluded,
        displayOrder: fee.displayOrder,
      })),
    });
  }
  await writeAudit(tx, ctx, {
    action: "CLIENT_SERVICE_FROM_AGREEMENT",
    resource: "services",
    resourceId: serviceId,
    summary: (existing ? "Linked " : "Started ") + item.variantNameSnapshot + " from a service agreement",
    after: { agreementId: input.agreementId, feeLines: existing ? 0 : input.fees.length } as Prisma.InputJsonValue,
  });
  return serviceId;
}

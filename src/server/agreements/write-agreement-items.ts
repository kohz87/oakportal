import { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { toJsonInput } from "@/server/billing/json-input";
import { itemScalarData, snapshotColumns } from "./item-data";
import { requireEntity } from "./require-entity";
import type { ScopedTx } from "@/lib/db/scoped-types";
import type { AgreementItemInput } from "./schemas";
import type { VariantSnapshot } from "./variant-snapshot-types";

// Writes the items of a draft in one transaction. Existing items keep their ids; an item whose variant changed takes
// the new catalog snapshot; items left out are deleted. Fee lines and company links are rewritten for every item.
export async function writeAgreementItems(
  tx: ScopedTx,
  ctx: Ctx,
  agreementId: string,
  items: readonly AgreementItemInput[],
  entityIds: ReadonlyMap<string, string>,
  snapshots: ReadonlyMap<string, VariantSnapshot>,
): Promise<void> {
  const existing = await tx.serviceAgreementItem.findMany({
    where: { agreementId },
    select: { id: true, serviceVariantId: true },
  });
  const existingById = new Map(existing.map((row) => [row.id, row]));
  const keptIds = items.flatMap((item) => (item.id && existingById.has(item.id) ? [item.id] : []));
  await tx.serviceAgreementItem.deleteMany({ where: { agreementId, id: { notIn: keptIds } } });

  for (const [displayOrder, input] of items.entries()) {
    const prior = input.id ? existingById.get(input.id) : undefined;
    if (input.id && !prior) throw new ValidationError("A service does not belong to this agreement.");
    const snapshot = snapshots.get(input.serviceVariantId);
    if (!snapshot) throw new ValidationError("Service not found.");
    const scalar = itemScalarData(input, displayOrder);
    const pinned = !prior || prior.serviceVariantId !== input.serviceVariantId ? snapshotColumns(snapshot) : null;
    const item = prior
      ? await tx.serviceAgreementItem.update({
          where: { id: prior.id },
          data: { ...scalar, ...pinned },
          select: { id: true },
        })
      : await tx.serviceAgreementItem.create({
          data: { ...scalar, ...snapshotColumns(snapshot), workspaceId: ctx.workspaceId, agreementId },
          select: { id: true },
        });

    await tx.serviceAgreementItemEntity.deleteMany({ where: { itemId: item.id } });
    await tx.serviceAgreementFeeLine.deleteMany({ where: { itemId: item.id } });
    for (const companyId of input.entityCompanyIds) {
      await tx.serviceAgreementItemEntity.create({
        data: { workspaceId: ctx.workspaceId, itemId: item.id, agreementEntityId: requireEntity(entityIds, companyId) },
      });
    }
    for (const [feeOrder, fee] of input.feeLines.entries()) {
      await tx.serviceAgreementFeeLine.create({
        data: {
          workspaceId: ctx.workspaceId,
          itemId: item.id,
          agreementEntityId: requireEntity(entityIds, fee.companyId),
          description: fee.description,
          amountCents: BigInt(fee.amountCents),
          currency: fee.currency,
          billingFrequency: fee.billingFrequency,
          customFrequencyLabel: fee.customFrequencyLabel,
          billingStartDate: fee.billingStartDate ? new Date(fee.billingStartDate + "T00:00:00.000Z") : new Date(input.startDate + "T00:00:00.000Z"),
          billingTiming: fee.billingTiming,
          postpaidTrigger: fee.billingTiming === "POSTPAID" ? fee.postpaidTrigger : null,
          tieredPricing: fee.tieredPricing ? toJsonInput(fee.tieredPricing) : Prisma.DbNull,
          isIncluded: fee.isIncluded,
          displayOrder: fee.displayOrder ?? feeOrder,
        },
      });
    }
  }
}

import { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import type { ScopedTx } from "@/lib/db/scoped-types";

// The internal form of applyDefaultFeeLines: no permission check. Applying a variant's default fees is part of assigning
// the service, so assignServiceVariant (which has checked services:create) calls this inside its own transaction.
// A service that already has fee lines is left alone. Returns how many lines were created.
export async function applyDefaultFeeLinesInTx(
  tx: ScopedTx,
  ctx: Ctx,
  input: { clientServiceId: string },
): Promise<number> {
  const service = await tx.clientService.findFirst({
    where: { id: input.clientServiceId, deletedAt: null },
    select: { id: true, serviceName: true, serviceVariantId: true, startDate: true, billingDisposition: true },
  });
  if (!service) throw new NotFoundError("Client service not found.");
  const existing = await tx.clientServiceFeeLine.count({ where: { clientServiceId: service.id } });
  if (existing > 0) return 0;
  const templates = await tx.serviceVariantFeeTemplate.findMany({
    where: { variantId: service.serviceVariantId },
    orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
  });
  if (templates.length === 0) return 0;
  await tx.clientServiceFeeLine.createMany({
    data: templates.map((template) => ({
      workspaceId: ctx.workspaceId,
      clientServiceId: service.id,
      description: template.description,
      amountCents: template.defaultAmountCents ?? BigInt(0),
      currency: template.currency,
      billingFrequency: template.billingFrequency,
      customFrequencyLabel: template.customFrequencyLabel,
      billingStartDate: template.billingTiming === "PREPAID" ? service.startDate : null,
      billingTiming: template.billingTiming,
      postpaidTrigger: template.postpaidTrigger,
      tieredPricing: template.tieredPricing ?? Prisma.DbNull,
      displayOrder: template.displayOrder,
      isActive: true,
    })),
  });
  if (service.billingDisposition === "UNREVIEWED") {
    await tx.clientService.update({ where: { id: service.id }, data: { billingDisposition: "CONFIGURED" } });
  }
  await writeAudit(tx, ctx, {
    action: "FEE_LINES_DEFAULTED",
    resource: "billing",
    resourceId: service.id,
    summary: "Added " + templates.length + " default fee line" + (templates.length === 1 ? "" : "s") + " to " + service.serviceName,
    after: { count: templates.length },
  });
  return templates.length;
}

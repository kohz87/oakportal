import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseTieredPricing } from "@/server/billing/tiered/parse-tiered-pricing";
import type { VariantSnapshot } from "./variant-snapshot-types";
import { readPlaceholders } from "./read-placeholders";

// Reads a live service variant with its scope-of-work partial and fee templates, for pinning into an agreement item.
export async function loadVariantSnapshot(ctx: Ctx, variantId: string): Promise<VariantSnapshot> {
  await requirePermission(ctx, "catalog", "read");
  const scoped = getScopedDb(ctx);
  const variant = await scoped.serviceVariant.findFirst({ where: { id: variantId, deletedAt: null } });
  if (!variant) throw new NotFoundError("Service not found.");
  if (!variant.sowPartialId) {
    throw new ValidationError("This service has no scope of work yet. Add one in the catalog first.", {
      serviceVariantId: ["No scope of work on this service."],
    });
  }
  const [family, partial, fees] = await Promise.all([
    scoped.serviceFamily.findFirst({ where: { id: variant.familyId }, select: { name: true } }),
    scoped.templatePartial.findFirst({
      where: { id: variant.sowPartialId, deletedAt: null },
      select: { id: true, version: true, content: true, placeholders: true },
    }),
    scoped.serviceVariantFeeTemplate.findMany({
      where: { variantId: variant.id },
      orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
    }),
  ]);
  if (!family) throw new NotFoundError("Service family not found.");
  if (!partial) {
    throw new ValidationError("The scope of work for this service was removed. Choose another service.", {
      serviceVariantId: ["Scope of work missing."],
    });
  }
  return {
    variantId: variant.id,
    variantVersion: variant.version,
    familyName: family.name,
    variantName: variant.name,
    serviceCadence: variant.serviceCadence,
    customCadenceLabel: variant.customCadenceLabel,
    partialId: partial.id,
    partialVersion: partial.version,
    partialContent: partial.content,
    placeholders: readPlaceholders(partial.placeholders),
    feeTemplates: fees.map((fee) => ({
      description: fee.description,
      defaultAmountCents: fee.defaultAmountCents,
      currency: fee.currency,
      billingFrequency: fee.billingFrequency,
      customFrequencyLabel: fee.customFrequencyLabel,
      billingTiming: fee.billingTiming,
      postpaidTrigger: fee.postpaidTrigger,
      tieredPricing: parseTieredPricing(fee.tieredPricing),
      displayOrder: fee.displayOrder,
    })),
  };
}


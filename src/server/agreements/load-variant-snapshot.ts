import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { WORD_NOTICE_HTML } from "@/lib/templates/word-section/word-notice-html";
import { parseTieredPricing } from "@/server/billing/tiered/parse-tiered-pricing";
import { readLibraryScope } from "@/server/generation/agreement/read-library-scope";
import type { VariantSnapshot } from "./variant-snapshot-types";
import { readPlaceholders } from "./read-placeholders";

// Reads a live service variant with its scope of work and fee templates, for pinning into an agreement item. A scope that is still a Word file is pinned as the text it reads as; one that
// cannot be read keeps the notice (one the disk did not give just now stops), which never prints: the letter stops and says why (load-scope-wordings.ts).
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
      where: { id: variant.sowPartialId },
      select: { id: true, name: true, displayName: true, deletedAt: true, version: true, content: true, contentJson: true, placeholders: true },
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
  if (partial.deletedAt) {
    throw new ValidationError("The scope of work of this service, " + (partial.displayName ?? partial.name) + ", is in the recycle bin. Restore it there, or choose another service.", {
      serviceVariantId: ["Its scope of work is in the recycle bin."],
    });
  }
  const scope = isOakDocTemplate(partial.contentJson) ? await readLibraryScope(partial) : partial;
  if ("problem" in scope && scope.tryAgain) throw new ConflictError("The scope of work for " + variant.name + " is needed for the agreement. " + scope.problem);
  return {
    variantId: variant.id,
    variantVersion: variant.version,
    familyName: family.name,
    variantName: variant.name,
    serviceCadence: variant.serviceCadence,
    customCadenceLabel: variant.customCadenceLabel,
    partialId: partial.id,
    partialVersion: partial.version,
    partialContent: "problem" in scope ? WORD_NOTICE_HTML : scope.content,
    placeholders: readPlaceholders("problem" in scope ? partial.placeholders : scope.placeholders),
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


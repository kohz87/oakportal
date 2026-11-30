import type { FeeTemplateRow } from "@/server/billing/fee-templates/list-fee-templates";
import type { ServiceFamilyDto } from "@/server/catalog/to-service-family-dto";

// The catalogue an agent may read: active families and variants only, each variant with its default fee lines and whether the
// company already has an active service of it. Families left with no active variant are dropped.
export function toAgentCatalogue(
  families: readonly ServiceFamilyDto[],
  fees: ReadonlyMap<string, FeeTemplateRow[]>,
  activeVariantIds: ReadonlySet<string>,
) {
  return families
    .filter((family) => family.isActive && family.archivedAt === null)
    .map((family) => ({
      familyId: family.id,
      familyName: family.name,
      variants: family.variants
        .filter((variant) => variant.isActive && variant.archivedAt === null)
        .map((variant) => ({
          id: variant.id,
          code: variant.code,
          name: variant.name,
          description: variant.description,
          cadence: variant.serviceCadence,
          alreadyActive: activeVariantIds.has(variant.id),
          fees: (fees.get(variant.id) ?? []).map((fee) => ({
            description: fee.description,
            amount: fee.defaultAmount,
            currency: fee.currency,
            frequency: fee.billingFrequency,
            timing: fee.billingTiming,
          })),
        })),
    }))
    .filter((family) => family.variants.length > 0);
}

import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { defaultFeeLines } from "./default-fee-lines";
import { loadVariantSnapshot } from "./load-variant-snapshot";
import type { AgreementItemInput } from "./schemas";
import type { VariantSnapshot } from "./variant-snapshot-types";

export type PreparedDraftItems = {
  items: AgreementItemInput[];
  snapshots: Map<string, VariantSnapshot>;
};

// Loads the catalog snapshot of every variant used and fills the fee lines of new items from the variant's fee
// templates. Items that already exist keep the fee lines they were sent with.
export async function prepareDraftItems(
  ctx: Ctx,
  items: readonly AgreementItemInput[],
  entityCompanyIds: readonly string[],
): Promise<PreparedDraftItems> {
  const snapshots = new Map<string, VariantSnapshot>();
  for (const variantId of new Set(items.map((item) => item.serviceVariantId))) {
    snapshots.set(variantId, await loadVariantSnapshot(ctx, variantId));
  }
  const prepared = items.map((item) => {
    const snapshot = snapshots.get(item.serviceVariantId);
    if (!snapshot) throw new ValidationError("Service not found.");
    const isNew = item.id === undefined;
    const covered = item.entityCompanyIds.filter((companyId) => entityCompanyIds.includes(companyId));
    if (covered.length !== item.entityCompanyIds.length) {
      throw new ValidationError("A service covers a company that is not on this agreement.", {
        entityCompanyIds: ["Pick companies from the agreement."],
      });
    }
    const feeLines = isNew && item.feeLines.length === 0
      ? defaultFeeLines(snapshot.feeTemplates, covered, item.startDate)
      : item.feeLines;
    for (const fee of feeLines) {
      if (!covered.includes(fee.companyId)) {
        throw new ValidationError("A fee line is for a company the service does not cover.", {
          feeLines: ["Remove the fee for a company the service does not cover."],
        });
      }
    }
    return { ...item, entityCompanyIds: covered, feeLines };
  });
  return { items: prepared, snapshots };
}

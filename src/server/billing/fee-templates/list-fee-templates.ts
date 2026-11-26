import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { centsToAmountText } from "../cents-to-amount-text";

export type FeeTemplateRow = {
  id: string;
  variantId: string;
  description: string;
  defaultAmount: string | null;
  currency: string;
  billingFrequency: string;
  customFrequencyLabel: string | null;
  billingTiming: string;
  postpaidTrigger: string | null;
  tieredPricing: unknown;
  displayOrder: number;
};

// The default fee lines of one catalog variant, in display order.
export async function listFeeTemplates(ctx: Ctx, variantId: string): Promise<FeeTemplateRow[]> {
  await requirePermission(ctx, "catalog", "read");
  const rows = await getScopedDb(ctx).serviceVariantFeeTemplate.findMany({
    where: { variantId },
    orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
  });
  return rows.map((row) => ({
    id: row.id,
    variantId: row.variantId,
    description: row.description,
    defaultAmount: row.defaultAmountCents == null ? null : centsToAmountText(row.defaultAmountCents),
    currency: row.currency,
    billingFrequency: row.billingFrequency,
    customFrequencyLabel: row.customFrequencyLabel,
    billingTiming: row.billingTiming,
    postpaidTrigger: row.postpaidTrigger,
    tieredPricing: row.tieredPricing,
    displayOrder: row.displayOrder,
  }));
}

import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { requirePermission } from "@/lib/permissions/require-permission";
import { centsToAmountText } from "../cents-to-amount-text";

export type FeeLineRow = {
  id: string;
  description: string;
  amount: string;
  currency: string;
  billingFrequency: string;
  customFrequencyLabel: string | null;
  billingStartDate: string | null;
  billingTiming: string;
  postpaidTrigger: string | null;
  tieredPricing: unknown;
  isActive: boolean;
  isIncluded: boolean;
  displayOrder: number;
};

// The fee lines of one client service that have not been removed.
export async function listFeeLines(ctx: Ctx, clientServiceId: string): Promise<FeeLineRow[]> {
  await requirePermission(ctx, "billing", "read");
  const rows = await getScopedDb(ctx).clientServiceFeeLine.findMany({
    where: { clientServiceId, deletedAt: null },
    orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
  });
  return rows.map((row) => ({
    id: row.id,
    description: row.description,
    amount: centsToAmountText(row.amountCents),
    currency: row.currency,
    billingFrequency: row.billingFrequency,
    customFrequencyLabel: row.customFrequencyLabel,
    billingStartDate: row.billingStartDate ? storedDayKey(row.billingStartDate) : null,
    billingTiming: row.billingTiming,
    postpaidTrigger: row.postpaidTrigger,
    tieredPricing: row.tieredPricing,
    isActive: row.isActive,
    isIncluded: row.isIncluded,
    displayOrder: row.displayOrder,
  }));
}

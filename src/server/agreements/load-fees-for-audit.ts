import type { ScopedTx } from "@/lib/db/scoped-types";
import { centsToAmountText } from "@/server/billing/cents-to-amount-text";

// The fees of an agreement draft as its history keeps them, a line each: "Annual return: USD 500.00, CUSTOM (every 2 years), PREPAID".
export async function loadFeesForAudit(tx: ScopedTx, agreementId: string): Promise<string[]> {
  const items = await tx.serviceAgreementItem.findMany({ where: { agreementId }, orderBy: [{ displayOrder: "asc" }, { id: "asc" }], select: { id: true } });
  const fees = await tx.serviceAgreementFeeLine.findMany({ where: { itemId: { in: items.map((item) => item.id) } }, orderBy: [{ displayOrder: "asc" }, { id: "asc" }] });
  return items.flatMap((item) =>
    fees
      .filter((fee) => fee.itemId === item.id)
      .map((fee) => fee.description + ": " + fee.currency + " " + centsToAmountText(fee.amountCents) + ", " + fee.billingFrequency + (fee.customFrequencyLabel ? " (" + fee.customFrequencyLabel + ")" : "") + ", " + fee.billingTiming),
  );
}

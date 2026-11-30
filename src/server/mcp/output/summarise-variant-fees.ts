import type { FeeTemplateRow } from "@/server/billing/fee-templates/list-fee-templates";

// One readable line per default fee for the approver, for example "Filing fee 1500.00 SGD annually". A tiered fee has no single
// amount, so it says so rather than showing a misleading one.
export function summariseVariantFees(fees: readonly FeeTemplateRow[]): string {
  if (fees.length === 0) return "no default fee lines";
  return fees
    .map((fee) => {
      const amount = fee.tieredPricing != null ? "tiered" : (fee.defaultAmount ?? "no default amount");
      return fee.description + " " + amount + " " + fee.currency + " " + fee.billingFrequency.toLowerCase();
    })
    .join("; ");
}

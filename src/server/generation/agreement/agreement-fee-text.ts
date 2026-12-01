import type { BillingFrequency } from "@/generated/prisma/client";
import { formatMoneyCents } from "@/lib/time/format-money-cents";
import { describeTieredPricing } from "@/server/billing/tiered/describe-tiered-pricing";
import { parseTieredPricing } from "@/server/billing/tiered/parse-tiered-pricing";

const FREQUENCY_WORDS: Record<BillingFrequency, string> = {
  MONTHLY: "per month",
  QUARTERLY: "per quarter",
  SEMI_ANNUALLY: "every six months",
  ANNUALLY: "per year",
  ONE_TIME: "one time",
  CUSTOM: "",
};

type FeeLike = {
  amountCents: bigint;
  currency: string;
  billingFrequency: BillingFrequency;
  customFrequencyLabel: string | null;
  isIncluded: boolean;
  tieredPricing: unknown;
};

// What a fee line prints in an engagement letter: "S$1,500.00 per month", "Included" for a fee included at no charge, or the quantity
// tiers for a postpaid fee priced by quantity. whole drops ".00" from a round amount ("S$1,500 per month") for a layout that shows round amounts.
export function agreementFeeText(fee: FeeLike, whole: boolean): string {
  const frequency = fee.billingFrequency === "CUSTOM" ? (fee.customFrequencyLabel ?? "") : FREQUENCY_WORDS[fee.billingFrequency];
  const tiers = parseTieredPricing(fee.tieredPricing);
  let amount: string;
  if (fee.isIncluded) return "Included";
  if (tiers) amount = describeTieredPricing(tiers, fee.currency).join("; ");
  else {
    amount = formatMoneyCents(Number(fee.amountCents), fee.currency);
    if (whole && fee.amountCents % BigInt(100) === BigInt(0)) amount = amount.replace(/\.00$/, "");
  }
  return frequency ? amount + " " + frequency : amount;
}


import { hundredths } from "./hundredths";
import { tieredMoneyText } from "./tiered-money-text";
import { quantityText } from "./quantity-text";
import type { TieredPricing } from "./tiered-pricing-types";

// One line per tier, e.g. "Up to 100: S$800.00" or "Above 100: S$5.00 per transaction".
export function describeTieredPricing(pricing: TieredPricing, currency: string): string[] {
  const unit = pricing.unitLabel.trim();
  return pricing.tiers.map((tier, index) => {
    const previous = index > 0 ? pricing.tiers[index - 1]!.upTo : null;
    const range = tier.upTo != null
      ? "Up to " + quantityText(tier.upTo)
      : previous != null ? "Above " + quantityText(previous) : "Any quantity";
    const parts: string[] = [];
    if (hundredths(tier.flatAmount) > BigInt(0)) parts.push(tieredMoneyText(tier.flatAmount, currency));
    if (hundredths(tier.unitAmount) > BigInt(0)) parts.push(tieredMoneyText(tier.unitAmount, currency) + " per " + unit);
    return range + ": " + (parts.length > 0 ? parts.join(" + ") : tieredMoneyText("0", currency));
  });
}

import { hundredths } from "./hundredths";
import { hundredthsToText } from "./hundredths-to-text";
import { unitsCost } from "./units-cost";
import type { TieredPricing } from "./tiered-pricing-types";

const ZERO = BigInt(0);

// The fee for a quantity as two-decimal text. VOLUME prices the whole quantity at the tier it falls in;
// GRADUATED prices each band of units at its own tier and adds them up.
export function priceTieredQuantity(pricing: TieredPricing, quantity: string): string {
  const units = hundredths(quantity);
  const tiers = pricing.tiers.map((tier) => ({
    upTo: tier.upTo == null ? null : hundredths(tier.upTo),
    flat: hundredths(tier.flatAmount),
    unit: hundredths(tier.unitAmount),
  }));
  if (pricing.mode === "VOLUME") {
    const tier = tiers.find((candidate) => candidate.upTo == null || units <= candidate.upTo) ?? tiers[tiers.length - 1]!;
    return hundredthsToText(tier.flat + unitsCost(units, tier.unit));
  }
  let total = ZERO;
  let floor = ZERO;
  for (const [index, tier] of tiers.entries()) {
    if (index > 0 && units <= floor) break;
    const ceiling = tier.upTo == null || units < tier.upTo ? units : tier.upTo;
    total += tier.flat + unitsCost(ceiling - floor, tier.unit);
    if (tier.upTo == null) break;
    floor = tier.upTo;
  }
  return hundredthsToText(total);
}

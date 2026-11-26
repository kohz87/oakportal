import { hundredths } from "./hundredths";
import { MAX_PRICING_TIERS, TIERED_PRICING_MODES, type TieredPricing, type TieredPricingIssue } from "./tiered-pricing-types";

const AMOUNT_PATTERN = /^\d{1,16}(\.\d{1,2})?$/;
const QUANTITY_PATTERN = /^\d{1,12}(\.\d{1,2})?$/;

// Problems with a tier table, keyed for form fields; an empty list means it is valid.
export function tieredPricingErrors(pricing: TieredPricing): TieredPricingIssue[] {
  const errors: TieredPricingIssue[] = [];
  if (!TIERED_PRICING_MODES.includes(pricing.mode)) errors.push({ path: ["mode"], message: "Choose how tiers are priced" });
  if (!pricing.unitLabel.trim()) errors.push({ path: ["unitLabel"], message: "Name what is counted, e.g. transaction" });
  if (pricing.tiers.length === 0) errors.push({ path: ["tiers"], message: "Add at least one tier" });
  if (pricing.tiers.length > MAX_PRICING_TIERS) errors.push({ path: ["tiers"], message: "At most " + MAX_PRICING_TIERS + " tiers" });
  let previous: bigint | null = null;
  pricing.tiers.forEach((tier, index) => {
    const last = index === pricing.tiers.length - 1;
    if (!AMOUNT_PATTERN.test(tier.flatAmount)) errors.push({ path: ["tiers", index, "flatAmount"], message: "Enter a flat fee (0 for none)" });
    if (!AMOUNT_PATTERN.test(tier.unitAmount)) errors.push({ path: ["tiers", index, "unitAmount"], message: "Enter a unit price (0 for none)" });
    if (last) {
      if (tier.upTo != null) errors.push({ path: ["tiers", index, "upTo"], message: "The last tier has no limit" });
      return;
    }
    if (tier.upTo == null || !QUANTITY_PATTERN.test(tier.upTo)) {
      errors.push({ path: ["tiers", index, "upTo"], message: "Enter the highest quantity in this tier" });
      return;
    }
    const upTo = hundredths(tier.upTo);
    if (upTo <= BigInt(0) || (previous != null && upTo <= previous)) {
      errors.push({ path: ["tiers", index, "upTo"], message: "Each tier must go higher than the one before" });
    }
    previous = upTo;
  });
  return errors;
}

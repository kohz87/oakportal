export const TIERED_PRICING_MODES = ["VOLUME", "GRADUATED"] as const;
export type TieredPricingMode = (typeof TIERED_PRICING_MODES)[number];

export const TIERED_PRICING_MODE_LABELS: Record<TieredPricingMode, string> = {
  VOLUME: "Whole quantity at its tier",
  GRADUATED: "Each tier priced separately",
};

export const MAX_PRICING_TIERS = 20;

export type TieredPricingTier = {
  // Highest quantity in this tier (decimal text); null on the last tier.
  upTo: string | null;
  flatAmount: string;
  unitAmount: string;
};

export type TieredPricing = {
  mode: TieredPricingMode;
  // What is counted, singular, e.g. "transaction".
  unitLabel: string;
  tiers: TieredPricingTier[];
};

export type TieredPricingIssue = { path: Array<string | number>; message: string };

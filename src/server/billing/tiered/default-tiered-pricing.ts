import type { TieredPricing } from "./tiered-pricing-types";

export function defaultTieredPricing(): TieredPricing {
  return {
    mode: "VOLUME",
    unitLabel: "transaction",
    tiers: [
      { upTo: "100", flatAmount: "0", unitAmount: "0" },
      { upTo: null, flatAmount: "0", unitAmount: "0" },
    ],
  };
}

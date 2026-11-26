import { tieredPricingErrors } from "./tiered-pricing-errors";
import { TIERED_PRICING_MODES, type TieredPricing, type TieredPricingMode } from "./tiered-pricing-types";

// Reads stored JSON as a tier table, or null when it is not a valid one.
export function parseTieredPricing(value: unknown): TieredPricing | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  if (!Array.isArray(record.tiers) || typeof record.unitLabel !== "string") return null;
  const mode = TIERED_PRICING_MODES.includes(record.mode as TieredPricingMode) ? (record.mode as TieredPricingMode) : "VOLUME";
  const tiers = record.tiers.map((tier) => {
    const row = (tier ?? {}) as Record<string, unknown>;
    return {
      upTo: typeof row.upTo === "string" ? row.upTo : null,
      flatAmount: typeof row.flatAmount === "string" ? row.flatAmount : "0",
      unitAmount: typeof row.unitAmount === "string" ? row.unitAmount : "0",
    };
  });
  const pricing: TieredPricing = { mode, unitLabel: record.unitLabel, tiers };
  return tieredPricingErrors(pricing).length === 0 ? pricing : null;
}

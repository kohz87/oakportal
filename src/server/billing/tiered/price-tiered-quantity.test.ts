import { describe, expect, it } from "vitest";
import { priceTieredQuantity } from "./price-tiered-quantity";
import { parseTieredPricing } from "./parse-tiered-pricing";
import { tieredPricingErrors } from "./tiered-pricing-errors";
import type { TieredPricing } from "./tiered-pricing-types";

const graduated: TieredPricing = {
  mode: "GRADUATED",
  unitLabel: "transaction",
  tiers: [
    { upTo: "100", flatAmount: "800.00", unitAmount: "0.00" },
    { upTo: "200", flatAmount: "0.00", unitAmount: "5.00" },
    { upTo: null, flatAmount: "0.00", unitAmount: "2.00" },
  ],
};

const volume: TieredPricing = { ...graduated, mode: "VOLUME" };

describe("priceTieredQuantity", () => {
  it("prices a graduated quantity band by band", () => {
    expect(priceTieredQuantity(graduated, "50")).toBe("800.00");
    expect(priceTieredQuantity(graduated, "150")).toBe("1050.00");
    expect(priceTieredQuantity(graduated, "250")).toBe("1400.00");
  });

  it("prices a volume quantity at the tier it falls in", () => {
    expect(priceTieredQuantity(volume, "50")).toBe("800.00");
    expect(priceTieredQuantity(volume, "150")).toBe("750.00");
    expect(priceTieredQuantity(volume, "250")).toBe("500.00");
  });

  it("rounds a fractional unit price half up to the cent", () => {
    const pricing: TieredPricing = { mode: "VOLUME", unitLabel: "page", tiers: [{ upTo: null, flatAmount: "0", unitAmount: "0.03" }] };
    expect(priceTieredQuantity(pricing, "1.5")).toBe("0.05");
  });
});

describe("tiered pricing validation", () => {
  it("accepts an ascending table", () => {
    expect(tieredPricingErrors(graduated)).toEqual([]);
  });

  it("rejects a tier that does not go higher than the one before", () => {
    const bad: TieredPricing = { ...graduated, tiers: [{ upTo: "100", flatAmount: "0", unitAmount: "0" }, { upTo: "100", flatAmount: "0", unitAmount: "0" }, { upTo: null, flatAmount: "0", unitAmount: "0" }] };
    expect(tieredPricingErrors(bad).map((issue) => issue.path.join("."))).toContain("tiers.1.upTo");
  });

  it("parses stored JSON only when it is a valid table", () => {
    expect(parseTieredPricing(graduated)?.mode).toBe("GRADUATED");
    expect(parseTieredPricing({ tiers: "nope", unitLabel: "x" })).toBeNull();
    expect(parseTieredPricing(null)).toBeNull();
  });
});

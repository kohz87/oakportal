import { describe, expect, it } from "vitest";
import { unitPriceFromAmount } from "./unit-price-from-amount";

describe("unitPriceFromAmount", () => {
  it("divides the amount by the quantity", () => {
    expect(unitPriceFromAmount(BigInt(3750), "3")).toBe(BigInt(1250));
    expect(unitPriceFromAmount(BigInt(1000), "4")).toBe(BigInt(250));
  });

  it("keeps the amount for a quantity of one or a zero quantity", () => {
    expect(unitPriceFromAmount(BigInt(999), "1")).toBe(BigInt(999));
    expect(unitPriceFromAmount(BigInt(999), "0")).toBe(BigInt(999));
  });
});

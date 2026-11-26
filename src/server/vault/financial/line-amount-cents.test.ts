import { describe, expect, it } from "vitest";
import { lineAmountCents } from "./line-amount-cents";

describe("lineAmountCents", () => {
  it("multiplies quantity by unit price in cents", () => {
    expect(lineAmountCents("3", BigInt(1250))).toBe(BigInt(3750));
    expect(lineAmountCents("1.5", BigInt(1001))).toBe(BigInt(1502));
  });

  it("rounds half away from zero to the cent", () => {
    // 0.5 x 1 cent = 0.5 cent, rounds up to 1 cent.
    expect(lineAmountCents("0.5", BigInt(1))).toBe(BigInt(1));
    expect(lineAmountCents("0.0001", BigInt(100))).toBe(BigInt(0));
  });

  it("keeps the sign of a credit line", () => {
    expect(lineAmountCents("2", BigInt(-500))).toBe(BigInt(-1000));
  });

  it("returns null when the amount is over 12 whole digits", () => {
    expect(lineAmountCents("1000000", BigInt("99999999999999"))).toBeNull();
  });

  it("returns null for an invalid quantity", () => {
    expect(lineAmountCents("x", BigInt(100))).toBeNull();
  });
});

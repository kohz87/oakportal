import { describe, expect, it } from "vitest";
import { inverseRateScaled } from "./inverse-rate-scaled";

describe("inverseRateScaled", () => {
  it("returns one over the rate, scaled by 1e8 and rounded", () => {
    // 1.27 SGD per USD is 0.78740157 USD per SGD.
    expect(inverseRateScaled(BigInt(127000000))).toBe(BigInt(78740157));
    expect(inverseRateScaled(BigInt(100000000))).toBe(BigInt(100000000));
  });

  it("rejects a zero rate", () => {
    expect(() => inverseRateScaled(BigInt(0))).toThrow(RangeError);
  });
});

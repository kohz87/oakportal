import { describe, expect, it } from "vitest";
import { divideRoundHalfUp } from "./divide-round-half-up";

describe("divideRoundHalfUp", () => {
  it("rounds halves away from zero", () => {
    expect(divideRoundHalfUp(BigInt(5), BigInt(2))).toBe(BigInt(3));
    expect(divideRoundHalfUp(BigInt(4), BigInt(2))).toBe(BigInt(2));
    expect(divideRoundHalfUp(BigInt(7), BigInt(3))).toBe(BigInt(2));
    expect(divideRoundHalfUp(BigInt(8), BigInt(3))).toBe(BigInt(3));
  });

  it("rounds negative halves away from zero", () => {
    expect(divideRoundHalfUp(-BigInt(5), BigInt(2))).toBe(-BigInt(3));
    expect(divideRoundHalfUp(-BigInt(7), BigInt(3))).toBe(-BigInt(2));
  });

  it("rejects a zero or negative denominator", () => {
    expect(() => divideRoundHalfUp(BigInt(1), BigInt(0))).toThrow(RangeError);
    expect(() => divideRoundHalfUp(BigInt(1), -BigInt(2))).toThrow(RangeError);
  });
});

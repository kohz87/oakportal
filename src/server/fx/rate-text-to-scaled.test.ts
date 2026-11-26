import { describe, expect, it } from "vitest";
import { rateTextToScaled } from "./rate-text-to-scaled";

describe("rateTextToScaled", () => {
  it("scales a plain decimal to eight places", () => {
    expect(rateTextToScaled("1.27")).toBe(BigInt(127000000));
    expect(rateTextToScaled("0.00000001")).toBe(BigInt(1));
    expect(rateTextToScaled("12")).toBe(BigInt(1200000000));
  });

  it("accepts a custom scale", () => {
    expect(rateTextToScaled("2.5", 2)).toBe(BigInt(250));
  });

  it("rejects signs, text, and too many decimals", () => {
    expect(() => rateTextToScaled("-1.2")).toThrow(RangeError);
    expect(() => rateTextToScaled("1.2.3")).toThrow(RangeError);
    expect(() => rateTextToScaled("abc")).toThrow(RangeError);
    expect(() => rateTextToScaled("1.123456789")).toThrow(RangeError);
  });
});

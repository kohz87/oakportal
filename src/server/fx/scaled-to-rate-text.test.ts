import { describe, expect, it } from "vitest";
import { scaledToRateText } from "./scaled-to-rate-text";

describe("scaledToRateText", () => {
  it("writes eight decimal places", () => {
    expect(scaledToRateText(BigInt(127000000))).toBe("1.27000000");
    expect(scaledToRateText(BigInt(1))).toBe("0.00000001");
    expect(scaledToRateText(BigInt(0))).toBe("0.00000000");
  });

  it("rejects negative values", () => {
    expect(() => scaledToRateText(-BigInt(1))).toThrow(RangeError);
  });
});

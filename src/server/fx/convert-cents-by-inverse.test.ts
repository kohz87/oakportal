import { describe, expect, it } from "vitest";
import { convertCentsByInverse } from "./convert-cents-by-inverse";

describe("convertCentsByInverse", () => {
  it("divides SGD cents by a currency-to-SGD rate", () => {
    // SGD 127.00 at 1.27 SGD per USD is USD 100.00.
    expect(convertCentsByInverse(BigInt(12700), BigInt(127000000))).toBe(BigInt(10000));
  });

  it("rounds to whole cents", () => {
    // SGD 1.00 at 1.27 is USD 0.787401... which is 79 cents.
    expect(convertCentsByInverse(BigInt(100), BigInt(127000000))).toBe(BigInt(79));
  });

  it("rejects a zero rate", () => {
    expect(() => convertCentsByInverse(BigInt(100), BigInt(0))).toThrow(RangeError);
  });
});

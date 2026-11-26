import { describe, expect, it } from "vitest";
import { convertCentsByRate } from "./convert-cents-by-rate";

describe("convertCentsByRate", () => {
  it("multiplies cents by a scaled rate and rounds to whole cents", () => {
    // USD 100.00 at 1.27 SGD per USD is SGD 127.00.
    expect(convertCentsByRate(BigInt(10000), BigInt(127000000))).toBe(BigInt(12700));
    // USD 0.01 at 1.27 is 0.0127 cents, which rounds to 1 cent.
    expect(convertCentsByRate(BigInt(1), BigInt(127000000))).toBe(BigInt(1));
    // 0.005 cents rounds half away from zero to 1 cent.
    expect(convertCentsByRate(BigInt(5), BigInt(10000000))).toBe(BigInt(1));
  });

  it("keeps the sign", () => {
    expect(convertCentsByRate(-BigInt(10000), BigInt(127000000))).toBe(-BigInt(12700));
  });
});

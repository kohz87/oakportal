import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { divideRoundHalfUp } from "./divide-round-half-up";
import { inverseRateScaled } from "./inverse-rate-scaled";
import { RATE_SCALE } from "./rate-scale";
import { rateTextToScaled } from "./rate-text-to-scaled";
import { scaledToRateText } from "./scaled-to-rate-text";
import { createManualRateSchema } from "./schemas";

// Invariants of the rate arithmetic. Rates are integers scaled by 1e8, so every step must be exact integer work.
const big = (n: number) => BigInt(n);
const MAX_DB_RATE = BigInt(10) ** BigInt(18); // Decimal(18, 8) holds fewer than 10^18 scaled units

describe("divideRoundHalfUp", () => {
  it("is within half a unit of the true quotient, and exact when the numerator divides evenly", () => {
    fc.assert(
      fc.property(fc.bigInt({ min: -(10n ** 30n), max: 10n ** 30n }), fc.bigInt({ min: 1n, max: 10n ** 20n }), (n, d) => {
        const q = divideRoundHalfUp(n, d);
        expect(2n * (q * d - n) <= d && 2n * (n - q * d) <= d).toBe(true);
        expect(divideRoundHalfUp(n * d, d)).toBe(n);
      }),
      { numRuns: 300 },
    );
  });

  it("rounds a half away from zero and treats a negative like the positive mirror", () => {
    fc.assert(
      fc.property(fc.bigInt({ min: 0n, max: 10n ** 25n }), fc.bigInt({ min: 1n, max: 10n ** 12n }), (n, d) => {
        expect(divideRoundHalfUp(-n, d)).toBe(-divideRoundHalfUp(n, d));
      }),
      { numRuns: 300 },
    );
    expect(divideRoundHalfUp(big(5), big(2))).toBe(big(3));
    expect(divideRoundHalfUp(big(-5), big(2))).toBe(big(-3));
  });

  it("is monotone in the numerator", () => {
    fc.assert(
      fc.property(fc.bigInt({ min: -(10n ** 20n), max: 10n ** 20n }), fc.bigInt({ min: 0n, max: 10n ** 10n }), fc.bigInt({ min: 1n, max: 10n ** 9n }), (n, step, d) => {
        expect(divideRoundHalfUp(n + step, d) >= divideRoundHalfUp(n, d)).toBe(true);
      }),
      { numRuns: 300 },
    );
  });

  it("refuses a zero or negative denominator", () => {
    expect(() => divideRoundHalfUp(big(1), big(0))).toThrow(RangeError);
    expect(() => divideRoundHalfUp(big(1), big(-3))).toThrow(RangeError);
  });
});

describe("rate text and scaled integers", () => {
  // rateTextToScaled reads at most 12 whole digits, so the round trip is stated for scaled values below 10^20 - 1.
  const scaledArb = fc.bigInt({ min: 0n, max: 10n ** 20n - 2n });

  it("scaledToRateText then rateTextToScaled gives the integer back", () => {
    fc.assert(fc.property(scaledArb, (s) => {
expect(rateTextToScaled(scaledToRateText(s))).toBe(s);
}), { numRuns: 300 });
  });

  it("always prints exactly eight decimals", () => {
    fc.assert(fc.property(scaledArb, (s) => {
expect(/^\d+\.\d{8}$/.test(scaledToRateText(s))).toBe(true);
}), { numRuns: 300 });
  });

  it("rateTextToScaled then scaledToRateText only pads zeros", () => {
    const text = fc
      .tuple(fc.integer({ min: 0, max: 999_999_999 }), fc.integer({ min: 0, max: 8 }), fc.bigInt({ min: 0n, max: 99_999_999n }))
      .map(([whole, digits, frac]) => (digits === 0 ? String(whole) : String(whole) + "." + frac.toString().padStart(8, "0").slice(0, digits)));
    fc.assert(
      fc.property(text, (t) => {
        const back = scaledToRateText(rateTextToScaled(t));
        const [w, f = ""] = t.split(".");
        expect(back).toBe(w + "." + f.padEnd(8, "0"));
      }),
      { numRuns: 300 },
    );
  });

  it("is strictly increasing: a larger scaled value never prints as a smaller number", () => {
    fc.assert(fc.property(scaledArb, (s) => {
expect(rateTextToScaled(scaledToRateText(s + 1n)) > rateTextToScaled(scaledToRateText(s))).toBe(true);
}), { numRuns: 200 });
  });

  it("rejects more decimals than the scale instead of rounding silently", () => {
    expect(() => rateTextToScaled("1.123456789")).toThrow(RangeError);
    expect(() => rateTextToScaled("-1")).toThrow(RangeError);
    expect(() => scaledToRateText(big(-1))).toThrow(RangeError);
  });
});

describe("inverse rate", () => {
  const rateArb = fc.bigInt({ min: 1n, max: 10n ** 17n });

  it("multiplies back to one within one unit of rounding", () => {
    fc.assert(
      fc.property(rateArb, (r) => {
        const inv = inverseRateScaled(r);
        // r * inv / 1e8 should be 1e8 (that is, 1.0) to within r/2 + inv/2 scaled units squared; check the tight bound on the rounding step.
        const error = r * inv - RATE_SCALE * RATE_SCALE;
        expect((error < 0n ? -error : error) * 2n <= r).toBe(true);
      }),
      { numRuns: 300 },
    );
  });

  it("never increases when the rate increases", () => {
    fc.assert(fc.property(rateArb, fc.bigInt({ min: 0n, max: 10n ** 12n }), (r, step) => {
expect(inverseRateScaled(r + step) <= inverseRateScaled(r)).toBe(true);
}), { numRuns: 300 });
  });

  it("is exactly self-inverse for rates that are powers of ten up to 1e8", () => {
    for (let k = 0; k <= 8; k += 1) {
      const r = 10n ** BigInt(k);
      expect(inverseRateScaled(inverseRateScaled(r))).toBe(r);
    }
  });

  it("refuses zero and negative rates", () => {
    expect(() => inverseRateScaled(big(0))).toThrow(RangeError);
    expect(() => inverseRateScaled(big(-1))).toThrow(RangeError);
  });
});

describe("manual rate form schema", () => {
  const rateField = createManualRateSchema.shape.rate;

  it("accepts only text whose scaled value is above zero and fits the Decimal(18, 8) column", () => {
    const text = fc.oneof(
      fc.stringMatching(/^[0-9]{1,12}(\.[0-9]{1,10})?$/),
      fc.string({ maxLength: 12 }),
    );
    fc.assert(
      fc.property(text, (t) => {
        const parsed = rateField.safeParse(t);
        if (!parsed.success) return;
        const scaled = rateTextToScaled(parsed.data);
        expect(scaled > 0n && scaled < MAX_DB_RATE).toBe(true);
      }),
      { numRuns: 400 },
    );
  });
});

import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { centsToAmountText } from "@/server/billing/cents-to-amount-text";
import { parseAmountCents } from "@/server/billing/parse-amount-cents";
import { percentToHundredths } from "@/lib/companies/percent-to-hundredths";
import { formatMoneyCents } from "./format-money-cents";
import { formatMoneyDecimal } from "./format-money-decimal";
import { groupThousands } from "./group-thousands";

// Invariants of money in integer cents: what is stored, what is typed, what is shown.
const MAX_PARSED = 10n ** 18n - 1n; // parseAmountCents reads up to 16 whole digits and two decimals

describe("amount text and integer cents", () => {
  it("parseAmountCents reads back what centsToAmountText wrote, for every non-negative amount it accepts", () => {
    fc.assert(
      fc.property(fc.bigInt({ min: 0n, max: MAX_PARSED }), (cents) => {
        expect(parseAmountCents(centsToAmountText(cents))).toBe(cents);
      }),
      { numRuns: 400 },
    );
  });

  it("centsToAmountText always has exactly two decimals and a minus sign only for negatives", () => {
    fc.assert(
      fc.property(fc.bigInt({ min: -(10n ** 20n), max: 10n ** 20n }), (cents) => {
        const text = centsToAmountText(cents);
        expect(/^-?\d+\.\d{2}$/.test(text)).toBe(true);
        expect(text.startsWith("-")).toBe(cents < 0n);
      }),
      { numRuns: 400 },
    );
  });

  it("a sum of cents is the same however the text is read (no rounding drift)", () => {
    fc.assert(
      fc.property(fc.array(fc.bigInt({ min: 0n, max: 10n ** 9n }), { maxLength: 30 }), (lines) => {
        const total = lines.reduce((a, b) => a + b, 0n);
        const reread = lines.map((c) => parseAmountCents(centsToAmountText(c))).reduce((a, b) => a + b, 0n);
        expect(reread).toBe(total);
      }),
      { numRuns: 200 },
    );
  });

  it("parseAmountCents refuses a sign, a third decimal, an exponent and a bare dot", () => {
    for (const bad of ["-1.00", "+1", "1.005", "1e3", ".5", "1.", "", "1,000.00", "17 000", "12345678901234567"]) {
      expect(() => parseAmountCents(bad)).toThrow();
    }
  });
});

describe("shown money", () => {
  it("formatMoneyCents shows the same digits as centsToAmountText, grouped in thousands, for whole cents", () => {
    fc.assert(
      fc.property(fc.integer({ min: -Number.MAX_SAFE_INTEGER, max: Number.MAX_SAFE_INTEGER }), (cents) => {
        const shown = formatMoneyCents(cents);
        const plain = shown.replace("S$", "").replace(/,/g, "");
        expect(plain).toBe(centsToAmountText(BigInt(cents)));
        expect(shown.includes("-")).toBe(cents < 0);
      }),
      { numRuns: 400 },
    );
  });

  it("groups thousands in threes from the right and never changes the digits", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: Number.MAX_SAFE_INTEGER }), (n) => {
        const text = groupThousands(n);
        expect(text.replace(/,/g, "")).toBe(String(n));
        for (const part of text.split(",").slice(1)) expect(part.length).toBe(3);
        expect(text.split(",")[0]!.length).toBeLessThanOrEqual(3);
      }),
      { numRuns: 300 },
    );
  });

  it("formatMoneyCents never prints a negative zero and rounds a fraction of a cent once", () => {
    expect(formatMoneyCents(-0.4)).toBe("S$0.00");
    expect(formatMoneyCents(0)).toBe("S$0.00");
    expect(() => formatMoneyCents(Number.NaN)).toThrow(RangeError);
    expect(() => formatMoneyCents(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });

  it("a currency code that is also an Object property name is still just a code", () => {
    // Counterexample found: CURRENCY_PREFIX["constructor"] used to be Object's own constructor function.
    for (const code of ["constructor", "toString", "__proto__", "hasOwnProperty"]) {
      expect(formatMoneyCents(100, code)).toBe(code + " 1.00");
      expect(formatMoneyDecimal("1.5", code)).toBe(code + " 1.50");
    }
  });

  it("formatMoneyDecimal keeps every whole digit of a long amount", () => {
    // Counterexample found: the whole part went through Number() and lost digits past 2^53.
    expect(formatMoneyDecimal("12345678901234567890.25")).toBe("S$12,345,678,901,234,567,890.25");
    fc.assert(
      fc.property(fc.stringMatching(/^[1-9][0-9]{0,24}$/), fc.stringMatching(/^[0-9]{0,4}$/), (whole, frac) => {
        const shown = formatMoneyDecimal(frac === "" ? whole : whole + "." + frac);
        expect(shown.replace("S$", "").replace(/,/g, "").split(".")[0]).toBe(whole);
      }),
      { numRuns: 300 },
    );
  });

  it("formatMoneyDecimal shows at least two and at most four decimals", () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[0-9]{1,6}$/), fc.stringMatching(/^[0-9]{0,8}$/), (whole, frac) => {
        const shown = formatMoneyDecimal(frac === "" ? whole : whole + "." + frac);
        const decimals = shown.split(".")[1]!;
        expect(decimals.length >= 2 && decimals.length <= 4).toBe(true);
      }),
      { numRuns: 300 },
    );
  });
});

describe("percentages", () => {
  it("a percentage with two decimals becomes exact hundredths, so shareholdings add up without drift", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 10000 }), (hundredths) => {
        const text = Math.floor(hundredths / 100) + "." + String(hundredths % 100).padStart(2, "0");
        expect(percentToHundredths(text)).toBe(hundredths);
      }),
      { numRuns: 400 },
    );
  });

  it("unreadable values count as zero", () => {
    for (const bad of [null, undefined, "", "abc", "NaN", "Infinity"]) expect(percentToHundredths(bad)).toBe(0);
  });
});

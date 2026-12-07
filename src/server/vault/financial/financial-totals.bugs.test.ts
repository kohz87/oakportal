import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkFinancialTotals } from "./check-financial-totals";
import { lineAmountCents } from "./line-amount-cents";
import { restoreMaskedIdNumbers } from "./restore-masked-id-numbers";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";

// Bugs: a receipt with no printed subtotal was flagged as wrong, or a wrong one passed (fcd53975); a save wrote the masked display
// text (S••••567A) over the stored ID number (b956e217, 639e1d8e).
const quantity = fc.constantFrom("1", "2", "3", "0.5", "2.25", "10", "7.5");
const unit = fc.integer({ min: 0, max: 5_000_00 });
const lines = fc.array(fc.tuple(quantity, unit), { minLength: 1, maxLength: 6 }).map((rows) =>
  rows.map(([q, u], i) => ({ position: i + 1, quantity: q, unitPriceCents: BigInt(u), amountCents: lineAmountCents(q, BigInt(u))! })),
);
const tax = fc.option(fc.integer({ min: 0, max: 99_999 }).map(BigInt), { nil: null });
const sum = (ls: { amountCents: bigint }[]) => ls.reduce((a, l) => a + l.amountCents, BigInt(0));

describe("checkFinancialTotals", () => {
  it("reports nothing for consistent numbers, with or without a printed subtotal", () => {
    fc.assert(
      fc.property(lines, tax, (ls, t) => {
        const withSub = { lines: ls, subtotalCents: sum(ls), taxCents: t, totalCents: sum(ls) + (t ?? BigInt(0)) };
        expect(checkFinancialTotals(withSub)).toEqual([]);
        expect(checkFinancialTotals({ ...withSub, subtotalCents: null })).toEqual([]);
      }),
      { numRuns: 200 },
    );
  });

  it("flags a wrong total by exactly its difference, and names the lines-versus-total check when there is no subtotal", () => {
    fc.assert(
      fc.property(lines, tax, fc.integer({ min: 1, max: 5000 }), fc.boolean(), (ls, t, off, negative) => {
        const delta = BigInt(negative ? -off : off);
        const right = sum(ls) + (t ?? BigInt(0));
        const withSub = checkFinancialTotals({ lines: ls, subtotalCents: sum(ls), taxCents: t, totalCents: right + delta });
        expect(withSub).toEqual([{ code: "TOTAL_MISMATCH", position: null, differenceCents: delta.toString() }]);
        const noSub = checkFinancialTotals({ lines: ls, subtotalCents: null, taxCents: t, totalCents: right + delta });
        expect(noSub).toEqual([{ code: "LINES_NOT_TOTAL", position: null, differenceCents: (-delta).toString() }]);
      }),
      { numRuns: 200 },
    );
  });
});

describe("restoreMaskedIdNumbers", () => {
  const id = fc.tuple(fc.constantFrom("S", "T", "F", "G"), fc.stringMatching(/^[0-9]{7}$/), fc.constantFrom("A", "B", "D", "Z"));
  const words = fc.constantFrom("Tan", "Trading Pte", "ref", "");

  it("puts the stored number back for every masked token, keeping the words the person typed around it", () => {
    fc.assert(
      fc.property(id, words, words, (parts, before, after) => {
        const original = parts.join("");
        const stored = "Tan " + original + " Trading";
        const typed = (before + " " + maskIdText(original) + " " + after).trim();
        expect(restoreMaskedIdNumbers(typed, stored)).toBe((before + " " + original + " " + after).trim());
      }),
    );
  });

  it("returns a value with no masked token exactly as typed, and refuses a token that has no stored original", () => {
    fc.assert(fc.property(fc.stringMatching(/^[A-Za-z0-9 ]{0,30}$/), (typed) => {
      expect(restoreMaskedIdNumbers(typed, "S1234567D")).toBe(typed);
    }));
    expect(() => restoreMaskedIdNumbers("S••••567D", null)).toThrow(/Retype/);
  });
});

import { describe, expect, it } from "vitest";
import { checkFinancialTotals } from "./check-financial-totals";

const line = (position: number, quantity: string, unit: number, amount: number) => ({
  position,
  quantity,
  unitPriceCents: BigInt(unit),
  amountCents: BigInt(amount),
});

describe("checkFinancialTotals", () => {
  it("reports nothing when the lines, subtotal, tax and total agree", () => {
    const flags = checkFinancialTotals({
      lines: [line(1, "2", 1000, 2000), line(2, "1", 550, 550)],
      subtotalCents: BigInt(2550),
      taxCents: BigInt(178),
      totalCents: BigInt(2728),
    });
    expect(flags).toEqual([]);
  });

  it("flags a line whose amount is not quantity times unit price", () => {
    const flags = checkFinancialTotals({
      lines: [line(1, "2", 1000, 2500)],
      subtotalCents: null,
      taxCents: null,
      totalCents: null,
    });
    expect(flags).toEqual([{ code: "LINE_AMOUNT_MISMATCH", position: 1, differenceCents: "500" }]);
  });

  it("allows a one cent rounding difference on a line", () => {
    const flags = checkFinancialTotals({
      lines: [line(1, "1.5", 1001, 1502)],
      subtotalCents: null,
      taxCents: null,
      totalCents: null,
    });
    expect(flags).toEqual([]);
  });

  it("flags lines that do not add up to the subtotal and a total that is not subtotal plus tax", () => {
    const flags = checkFinancialTotals({
      lines: [line(1, "1", 1000, 1000)],
      subtotalCents: BigInt(1100),
      taxCents: BigInt(90),
      totalCents: BigInt(1200),
    });
    expect(flags).toEqual([
      { code: "LINES_NOT_SUBTOTAL", position: null, differenceCents: "-100" },
      { code: "TOTAL_MISMATCH", position: null, differenceCents: "10" },
    ]);
  });

  it("treats a missing tax as zero", () => {
    const flags = checkFinancialTotals({
      lines: [],
      subtotalCents: BigInt(1000),
      taxCents: null,
      totalCents: BigInt(1000),
    });
    expect(flags).toEqual([]);
  });
});

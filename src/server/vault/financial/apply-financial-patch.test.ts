import { describe, expect, it } from "vitest";
import { applyFinancialPatch } from "./apply-financial-patch";
import { blankFinancialValues } from "./blank-financial-values";

describe("applyFinancialPatch", () => {
  it("changes only the fields sent and replaces the lines when they are sent", () => {
    const current = { ...blankFinancialValues(), vendorName: "Kopi Lane Supplies", totalCents: BigInt(500) };
    const next = applyFinancialPatch(current, {
      documentId: "doc1",
      documentDate: "2026-11-03",
      total: "1,234.50",
      lines: [{ description: "Coffee beans", quantity: "2", unitPrice: "600.25", amount: "1200.50" }],
    });
    expect(next.vendorName).toBe("Kopi Lane Supplies");
    expect(next.totalCents).toBe(BigInt(123450));
    expect(next.documentDate?.toISOString()).toBe("2026-11-03T00:00:00.000Z");
    expect(next.lines).toEqual([
      { position: 1, description: "Coffee beans", quantity: "2.0000", unitPriceCents: BigInt(60025), amountCents: BigInt(120050) },
    ]);
  });

  it("clears a field sent as null and keeps lines when none are sent", () => {
    const current = { ...blankFinancialValues(), dueDate: new Date("2026-12-01T00:00:00Z"), lines: [] };
    const next = applyFinancialPatch(current, { documentId: "doc1", dueDate: null });
    expect(next.dueDate).toBeNull();
    expect(next.lines).toEqual([]);
  });
});

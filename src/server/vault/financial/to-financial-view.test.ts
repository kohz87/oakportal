import { describe, expect, it } from "vitest";
import { toFinancialView, type FinancialRowInput } from "./to-financial-view";

const row: FinancialRowInput = {
  documentId: "doc1",
  kind: "BILL",
  reviewStatus: "IN_REVIEW",
  vendorName: "Kopi Lane Supplies",
  documentNumber: "B-88",
  documentDate: new Date("2026-11-03T00:00:00Z"),
  dueDate: null,
  currency: "SGD",
  subtotalCents: BigInt(10000),
  taxCents: BigInt(900),
  totalCents: BigInt(10900),
  flags: [{ code: "TOTAL_MISMATCH", position: null, differenceCents: "5" }],
  model: "openai/gpt-4o-mini",
  approvedByName: null,
  approvedAt: null,
  updatedAt: new Date("2026-11-04T01:02:03.000Z"),
  lines: [
    { id: "l2", position: 2, description: "Paper", quantity: { toString: () => "2.0000" }, unitPriceCents: BigInt(500), amountCents: BigInt(1000) },
    { id: "l1", position: 1, description: "Pens", quantity: { toString: () => "10.0000" }, unitPriceCents: BigInt(0), amountCents: BigInt(9000) },
  ],
};

describe("toFinancialView", () => {
  it("sends money as text of cents, dates as day keys and lines in position order", () => {
    const view = toFinancialView(row);
    expect(view.documentDate).toBe("2026-11-03");
    expect(view.dueDate).toBeNull();
    expect(view.totalCents).toBe("10900");
    expect(view.lines.map((line) => line.description)).toEqual(["Pens", "Paper"]);
    expect(view.lines[0]?.quantity).toBe("10.0000");
    expect(view.flags).toEqual([{ code: "TOTAL_MISMATCH", position: null, differenceCents: "5" }]);
  });

  it("gives no flags when the stored value is not a list", () => {
    expect(toFinancialView({ ...row, flags: null }).flags).toEqual([]);
  });
});

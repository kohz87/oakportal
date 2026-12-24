import { describe, expect, it } from "vitest";
import { summarizeChanges } from "./summarize-changes";

describe("summarizeChanges for financial proposals", () => {
  it("shows an agent's correction field by field", () => {
    const lines = summarizeChanges({
      op: "financialUpdate",
      documentId: "d1",
      patch: {
        vendorName: "Harbourline Logistics Pte. Ltd.",
        documentDate: "2026-11-03",
        currency: "SGD",
        total: "1,090.00",
        lines: [{ description: "Pallet hire", quantity: "3", unitPrice: "12.50", amount: "37.50" }],
      },
      expectedUpdatedAt: null,
    });
    const text = lines.map((line) => line.label + "=" + line.value);
    expect(text).toContain("Vendor=Harbourline Logistics Pte. Ltd.");
    expect(text).toContain("Document date=3 Nov 2026");
    expect(text).toContain("Total=S$1,090.00");
    expect(text).toContain("Line 1=Pallet hire: 3 x S$12.50 = S$37.50");
    expect(text.some((entry) => entry.startsWith("Patch="))).toBe(false);
  });

  it("says that a correction with an empty list takes every line item away, and says nothing of lines it leaves out", () => {
    const of = (patch: object) => summarizeChanges({ op: "financialUpdate", patch }).slice(1);
    expect(of({ lines: [] })).toEqual([{ label: "Line items", value: "All removed" }]);
    expect(of({ vendorName: "ZZ UX TEST" })).toEqual([{ label: "Vendor", value: "ZZ UX TEST" }]);
  });

  it("puts a currency to an amount only when the correction gives one", () => {
    const of = (patch: object) => summarizeChanges({ op: "financialUpdate", patch }).map((line) => line.value);
    expect(of({ total: "1,234.50" })).toContain("1,234.50");
    expect(of({ total: "-1,234.50", currency: null })).toContain("-1,234.50");
    expect(of({ total: "1,234.50", currency: "USD" })).toContain("USD 1,234.50");
    expect(of({ lines: [{ description: "Hire", quantity: "2", unitPrice: "5.00", amount: "10.00" }] })).toContain("Hire: 2 x 5.00 = 10.00");
  });

  it("shows what an approval covers and its findings, and says the acknowledgement does not carry over", () => {
    const lines = summarizeChanges({
      op: "financialApprove",
      documentId: "d1",
      expectedUpdatedAt: "2026-11-04T01:02:03.000Z",
      snapshot: {
        kind: "BILL",
        vendorName: "Kopi Lane Supplies",
        documentDate: "2026-11-03",
        subtotalCents: "10000",
        taxCents: null,
        totalCents: "12000",
        currency: "SGD",
        lines: [{ position: 1, description: "Coffee beans", quantity: "10", unitPriceCents: "1000", amountCents: "10000" }],
        flags: [{ code: "TOTAL_MISMATCH", position: null, differenceCents: "2000" }],
      },
    });
    const text = lines.map((line) => line.label + "=" + line.value);
    expect(text).toContain("Total=S$120.00");
    expect(text).toContain("Line 1=Coffee beans: 10 x S$10.00 = S$100.00");
    expect(text.some((entry) => entry.startsWith("Finding=The total differs"))).toBe(true);
    expect(text.some((entry) => entry.startsWith("Acknowledgement=Not carried over"))).toBe(true);
  });
});

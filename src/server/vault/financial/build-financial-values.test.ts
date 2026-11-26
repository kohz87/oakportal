import { describe, expect, it } from "vitest";
import type { AiFinancialReading } from "./ai-reply-schema";
import { buildFinancialValues } from "./build-financial-values";

const reading = (overrides: Partial<AiFinancialReading>): AiFinancialReading => ({
  kind: "INVOICE",
  vendorName: "Harbourline Logistics Pte. Ltd.",
  documentNumber: "INV-2026-0412",
  documentDate: "2026-11-03",
  dueDate: null,
  currency: "SGD",
  subtotal: "200.00",
  tax: "18.00",
  total: "218.00",
  lines: [],
  ...overrides,
});

describe("buildFinancialValues", () => {
  it("turns amounts into cents and dates into UTC midnight", () => {
    const values = buildFinancialValues(reading({}));
    expect(values.subtotalCents).toBe(BigInt(20000));
    expect(values.taxCents).toBe(BigInt(1800));
    expect(values.totalCents).toBe(BigInt(21800));
    expect(values.documentDate?.toISOString()).toBe("2026-11-03T00:00:00.000Z");
    expect(values.dueDate).toBeNull();
    expect(values.kind).toBe("INVOICE");
  });

  it("fills a missing line amount from quantity and unit price, and a missing unit price from the amount", () => {
    const values = buildFinancialValues(
      reading({
        lines: [
          { description: "Pallet hire", quantity: "3", unitPrice: "12.50", amount: null },
          { description: "Fuel surcharge", quantity: null, unitPrice: null, amount: "40" },
        ],
      }),
    );
    expect(values.lines).toEqual([
      { position: 1, description: "Pallet hire", quantity: "3.0000", unitPriceCents: BigInt(1250), amountCents: BigInt(3750) },
      { position: 2, description: "Fuel surcharge", quantity: "1.0000", unitPriceCents: BigInt(4000), amountCents: BigInt(4000) },
    ]);
  });

  it("maps OTHER to an invoice and keeps receipts and bills", () => {
    expect(buildFinancialValues(reading({ kind: "OTHER" })).kind).toBe("INVOICE");
    expect(buildFinancialValues(reading({ kind: "RECEIPT" })).kind).toBe("RECEIPT");
    expect(buildFinancialValues(reading({ kind: "BILL" })).kind).toBe("BILL");
  });
});

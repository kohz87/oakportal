import { describe, expect, it } from "vitest";
import type { FinancialValues } from "./build-financial-values";
import { keepStoredWhenMasked } from "./keep-stored-when-masked";

const line = (id: string, position: number, description: string) => ({ id, position, description, quantity: "1.0000", unitPriceCents: BigInt(100), amountCents: BigInt(100) });
const CURRENT: FinancialValues = {
  kind: "BILL", vendorName: "Tan S8812345D Trading", documentNumber: "INV-1", documentDate: null, dueDate: null, currency: "SGD",
  subtotalCents: null, taxCents: null, totalCents: null,
  lines: [line("l1", 1, "Fee for S1234567D"), line("l2", 2, "Fee for S7654567D")],
};
const input = (id: string | undefined, description: string) => ({ ...(id === undefined ? {} : { id }), description, quantity: "1", unitPrice: "1.00", amount: "1.00" });

describe("keepStoredWhenMasked", () => {
  it("leaves a field shown masked and not changed out of the patch", () => {
    const next = keepStoredWhenMasked(CURRENT, { documentId: "d1", vendorName: "Tan S••••345D Trading", documentNumber: "INV-1" });
    expect("vendorName" in next).toBe(false);
    expect("documentNumber" in next).toBe(false);
  });

  it("puts the original back when the person edits around a masked number", () => {
    expect(keepStoredWhenMasked(CURRENT, { documentId: "d1", vendorName: "Tan S••••345D Trading Pte" }).vendorName).toBe("Tan S8812345D Trading Pte");
    expect(keepStoredWhenMasked(CURRENT, { documentId: "d1", vendorName: "Harbourline Logistics" }).vendorName).toBe("Harbourline Logistics");
  });

  it("matches lines by id, so two stored numbers with the same mask never swap, even when lines are reordered", () => {
    const next = keepStoredWhenMasked(CURRENT, { documentId: "d1", lines: [input("l2", "Fee for S••••567D (second)"), input("l1", "Fee for S••••567D")] });
    expect(next.lines?.map((l) => l.description)).toEqual(["Fee for S7654567D (second)", "Fee for S1234567D"]);
  });

  it("refuses a masked line that carries no id or an unknown id, and keeps a new line the person typed", () => {
    expect(() => keepStoredWhenMasked(CURRENT, { documentId: "d1", lines: [input(undefined, "Fee for S••••567D")] })).toThrow("Retype the ID number in full");
    expect(() => keepStoredWhenMasked(CURRENT, { documentId: "d1", lines: [input("zzz", "Fee for S••••567D")] })).toThrow("Retype the ID number in full");
    expect(keepStoredWhenMasked(CURRENT, { documentId: "d1", lines: [input(undefined, "Courier")] }).lines?.[0]?.description).toBe("Courier");
  });
});

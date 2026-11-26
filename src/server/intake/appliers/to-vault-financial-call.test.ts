import { describe, expect, it } from "vitest";
import { toVaultFinancialCall } from "./to-vault-financial-call";

describe("toVaultFinancialCall", () => {
  it("turns an update proposal into the update input for its own document", () => {
    const call = toVaultFinancialCall({
      op: "financialUpdate",
      documentId: "d1",
      patch: { documentId: "other", vendorName: "Harbourline Logistics Pte. Ltd.", total: "109.00" },
    });
    expect(call).toEqual({ op: "financialUpdate", input: { documentId: "d1", vendorName: "Harbourline Logistics Pte. Ltd.", total: "109.00" } });
  });

  it("reads an approval and defaults the acknowledgement to false", () => {
    expect(toVaultFinancialCall({ op: "financialApprove", documentId: "d1" })).toEqual({
      op: "financialApprove",
      input: { documentId: "d1", acknowledgeFlags: false },
    });
    expect(toVaultFinancialCall({ op: "financialApprove", documentId: "d1", acknowledgeFlags: true }).input).toMatchObject({ acknowledgeFlags: true });
  });

  it("refuses other operations, missing documents and bad patches", () => {
    expect(() => toVaultFinancialCall({ op: "createDocumentRequest", documentId: "d1" })).toThrow(/no usable details/);
    expect(() => toVaultFinancialCall({ op: "financialApprove" })).toThrow(/no usable details/);
    expect(() => toVaultFinancialCall({ op: "financialUpdate", documentId: "d1", patch: [] })).toThrow(/no usable details/);
    expect(() => toVaultFinancialCall(null)).toThrow(/no usable details/);
  });
});

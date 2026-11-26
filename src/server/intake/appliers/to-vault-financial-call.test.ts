import { describe, expect, it } from "vitest";
import { toVaultFinancialCall } from "./to-vault-financial-call";

describe("toVaultFinancialCall", () => {
  it("turns an update proposal into the update input for its own document", () => {
    const call = toVaultFinancialCall({
      op: "financialUpdate",
      documentId: "d1",
      patch: { documentId: "other", vendorName: "Harbourline Logistics Pte. Ltd.", total: "109.00", expectedUpdatedAt: null },
    });
    expect(call).toEqual({
      op: "financialUpdate",
      input: { documentId: "d1", vendorName: "Harbourline Logistics Pte. Ltd.", total: "109.00", expectedUpdatedAt: null },
    });
  });

  it("pins an approval to the reading the agent saw and never carries the agent's acknowledgement over", () => {
    const call = toVaultFinancialCall({
      op: "financialApprove",
      documentId: "d1",
      acknowledgeFlags: true,
      expectedUpdatedAt: "2026-11-04T01:02:03.000Z",
    });
    expect(call).toEqual({
      op: "financialApprove",
      input: { documentId: "d1", acknowledgeFlags: false, expectedUpdatedAt: "2026-11-04T01:02:03.000Z" },
    });
  });

  it("refuses an approval that does not name the reading it covers", () => {
    expect(() => toVaultFinancialCall({ op: "financialApprove", documentId: "d1" })).toThrow(/no usable details/);
  });

  it("refuses other operations, missing documents and bad patches", () => {
    expect(() => toVaultFinancialCall({ op: "createDocumentRequest", documentId: "d1" })).toThrow(/no usable details/);
    expect(() => toVaultFinancialCall({ op: "financialApprove" })).toThrow(/no usable details/);
    expect(() => toVaultFinancialCall({ op: "financialUpdate", documentId: "d1", patch: [] })).toThrow(/no usable details/);
    expect(() => toVaultFinancialCall(null)).toThrow(/no usable details/);
  });
});

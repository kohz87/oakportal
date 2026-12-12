import { describe, expect, it } from "vitest";
import type { FinancialReviewStatus } from "@/server/vault/financial/financial-types";
import { toVaultRows, type VaultDocumentInput } from "./to-vault-rows";

// A vault file as listVaultDocuments returns it.
function vaultDoc(pipelineStatus: string, financialStatus: FinancialReviewStatus | null): VaultDocumentInput {
  return {
    id: "d1",
    fileName: "Accounts.pdf",
    category: null,
    createdAt: new Date("2026-12-01"),
    uploadedByName: null,
    pipelineStatus,
    financialStatus,
  };
}

describe("toVaultRows status", () => {
  it("shows an extracted file whose financial reading is approved as Approved", () => {
    expect(toVaultRows([vaultDoc("EXTRACTION_DONE", "APPROVED")])[0].status).toBe("Approved");
  });

  it("shows an extracted file without an approved reading as Pending review", () => {
    expect(toVaultRows([vaultDoc("EXTRACTION_DONE", null)])[0].status).toBe("Pending review");
  });

  it("shows a split file as Split", () => {
    expect(toVaultRows([vaultDoc("SPLIT_DONE", null)])[0].status).toBe("Split");
  });
});

import { describe, expect, it } from "vitest";
import type { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { toVaultPickerDocument } from "./to-vault-picker-document";

type VaultRow = Awaited<ReturnType<typeof listVaultDocuments>>["rows"][number];

function row(overrides: Partial<VaultRow>): VaultRow {
  return {
    id: "d1",
    fileName: "ZZ UX TEST consent.pdf",
    originalFileName: "ZZ UX TEST consent.pdf",
    category: null,
    companyId: "c1",
    companyName: "ZZ UX TEST Pte. Ltd.",
    createdAt: new Date("2026-11-25T03:00:00Z"),
    ...overrides,
  } as unknown as VaultRow;
}

// The detail line of a vault row: the category (when there is one) and the upload date, day first.
describe("toVaultPickerDocument", () => {
  it("gives the date alone when the document has no category", () => {
    expect(toVaultPickerDocument(row({})).detail).toBe("25 Nov 2026");
  });

  it("gives the category, a dot and the date when there is a category", () => {
    expect(toVaultPickerDocument(row({ category: "CONTRACTS" })).detail).toBe("Contracts · 25 Nov 2026");
  });

  it("is never blocked, and keeps the company of the row", () => {
    expect(toVaultPickerDocument(row({}))).toMatchObject({ id: "d1", companyId: "c1", companyName: "ZZ UX TEST Pte. Ltd.", blockedReason: null });
  });
});

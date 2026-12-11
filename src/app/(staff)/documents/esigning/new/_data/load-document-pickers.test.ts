import { describe, expect, it, vi } from "vitest";
import { loadDocumentPickers } from "./load-document-pickers";

vi.mock("../../../../_shared/load-company-choices", () => ({ loadCompanyChoices: async () => [] }));
vi.mock("@/server/generation/list-generated-documents", () => ({ listGeneratedDocuments: async () => [] }));
vi.mock("@/server/sharepoint/load-sharepoint-connector", () => ({ loadSharePointConnector: async () => null }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({}) }));
vi.mock("@/server/vault/list-vault-documents", () => ({
  listVaultDocuments: async () => ({
    rows: [
      { id: "v1", fileName: "Resolution.pdf", originalFileName: "Resolution.pdf", category: null, companyId: null, companyName: null, createdAt: new Date("2026-11-25T03:00:00Z") },
      { id: "v2", fileName: "Resolution.pdf", originalFileName: "Resolution.pdf", category: "CONTRACTS", companyId: null, companyName: null, createdAt: new Date("2026-11-25T03:00:00Z") },
    ],
  }),
}));

describe("the vault document picker's details", () => {
  it("leaves out the category when a file has none, instead of saying Not set", async () => {
    const { vault } = await loadDocumentPickers({} as never);
    expect(vault[0].detail).toBe("25 Nov 2026");
    expect(vault[1].detail).toBe("Contracts · 25 Nov 2026");
  });
});

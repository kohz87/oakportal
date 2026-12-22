import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { VaultFoldersView } from "./VaultFoldersView";

vi.mock("../../../_shared/read-company-scope", () => ({ readCompanyScope: async () => "c1" }));
vi.mock("../../../_shared/load-company-names", () => ({ loadCompanyNames: async () => new Map() }));
const folder = vi.hoisted(() => ({ count: 2, asked: [] as { limit: number; page: number }[] }));
vi.mock("@/server/vault/load-vault-folder-groups", () => ({
  loadVaultFolderGroups: async () => [{ category: "ACCOUNTS_PAYABLE", documentType: "PDF", count: folder.count }],
}));
vi.mock("./VaultFolderClientPicker", () => ({ VaultFolderClientPicker: () => null }));

const company = "Kopi Lane Holdings Pte. Ltd.";
const base = { fileName: "", originalFileName: "", category: "ACCOUNTS_PAYABLE", companyName: company, createdAt: new Date("2026-11-25T03:00:00Z"), pipelineStatus: "EXTRACTION_DONE" };
vi.mock("@/server/vault/list-vault-documents", () => ({
  listVaultDocuments: async (_ctx: unknown, input: { limit: number; page: number }) => {
    folder.asked.push(input);
    return {
    total: folder.count,
    rows: [
      { ...base, id: "a", fileName: "Receipt A.pdf", originalFileName: "Receipt A.pdf", financialStatus: "APPROVED" },
      { ...base, id: "b", fileName: "Receipt B.pdf", originalFileName: "Receipt B.pdf", financialStatus: null },
    ],
  };
  },
}));

describe("the client folders view", () => {
  it("shows an approved file as Approved and one still waiting as Pending review", async () => {
    const html = renderToStaticMarkup(
      await VaultFoldersView({
        ctx: {} as never,
        params: { companyId: "c1", folder: "" } as never,
        companies: [{ value: "c1", label: company }],
      }),
    );
    const occurrences = (text: string) => html.split(text).length - 1;
    expect(occurrences(">Approved<")).toBe(1);
    expect(occurrences(">Pending review<")).toBe(1);
  });

  it("reads 50 documents a page, shows the pager, and reads the last page for a page past the end", async () => {
    folder.count = 120;
    folder.asked.length = 0;
    const html = renderToStaticMarkup(await VaultFoldersView({ ctx: {} as never, params: { companyId: "c1", folder: "" } as never, companies: [{ value: "c1", label: company }], page: 99 }));
    expect(folder.asked).toEqual([expect.objectContaining({ limit: 50, page: 3 })]);
    expect(html).toContain("101-120 of 120 documents");
    expect(html).not.toContain("Showing the first");
    folder.count = 2;
  });
});

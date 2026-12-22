import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { listGeneratedDocuments } from "@/server/generation/list-generated-documents";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { loadCompanyGenerated } from "./documents/load-company-generated";
import type { CompanyGeneratedRow } from "./documents/load-company-generated";
import { DocumentsTab } from "./DocumentsTab";

vi.mock("@/server/vault/list-vault-documents", () => ({
  listVaultDocuments: vi.fn(async () => ({
    rows: [
      { id: "v1", fileName: "ZZ minutes 1.pdf", category: "CORPORATE_SECRETARIAL", createdAt: new Date("2026-12-01T00:00:00Z"), pipelineStatus: "FILED_NOT_READ", financialStatus: null, uploadedByName: "ZZ Tester" },
      { id: "v2", fileName: "ZZ minutes 2.pdf", category: "CORPORATE_SECRETARIAL", createdAt: new Date("2026-12-02T00:00:00Z"), pipelineStatus: "FILED_NOT_READ", financialStatus: null, uploadedByName: null },
      { id: "v3", fileName: "ZZ bank statement.pdf", category: "TREASURY", createdAt: new Date("2026-12-03T00:00:00Z"), pipelineStatus: "FILED_NOT_READ", financialStatus: null, uploadedByName: null },
    ],
  })),
}));
vi.mock("@/server/requests/list-requests-for-company", () => ({ listRequestsForCompany: vi.fn(async () => []) }));
vi.mock("@/server/requests/list-request-contacts", () => ({ listRequestContacts: vi.fn(async () => []) }));
vi.mock("./documents/load-company-generated", () => ({ loadCompanyGenerated: vi.fn() }));
vi.mock("@/server/generation/list-generated-documents", () => ({ listGeneratedDocuments: vi.fn(async () => []) }));
vi.mock("@/server/esigning/list-envelopes", () => ({ listEnvelopes: vi.fn(async () => ({ total: 7 })) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: vi.fn(async () => true) }));
vi.mock("@/server/sharepoint/load-clients-folder-name", () => ({ loadClientsFolderName: vi.fn(async () => "Clients") }));
vi.mock("@/server/sharepoint/load-sharepoint-connector", () => ({ loadSharePointConnector: vi.fn(async () => ({})) }));
vi.mock("../../_lib/load-if-permitted", () => ({ loadIfPermitted: async (load: () => Promise<unknown>) => load() }));
vi.mock("./documents/DocumentDropZone", () => ({ DocumentDropZone: () => null }));
vi.mock("./documents/RequestDocumentsButton", () => ({ RequestDocumentsButton: () => null }));
vi.mock("./documents/RequestsCard", () => ({ RequestsCard: () => null }));
vi.mock("./documents/VaultDocumentsTable", () => ({ VaultDocumentsTable: ({ rows }: { rows: { id: string }[] }) => <p data-order>{rows.map((r) => r.id).join(",")}</p> }));
vi.mock("./documents/FolderManageButtons", () => ({ FolderManageButtons: () => <span>manage</span> }));
vi.mock("./documents/LinkFolderButton", () => ({ LinkFolderButton: (props: { label: string }) => <button>{props.label}</button> }));

// Three made-up generated documents, in the shape the loader returns.
const THREE_GENERATED: CompanyGeneratedRow[] = [1, 2, 3].map((n) => ({
  id: "g" + n,
  title: "ZZ generated " + n,
  status: "DRAFT",
  companyId: "co1",
  companyName: "ZZ Test Co",
  templateName: "",
  createdByName: "ZZ Tester",
  finalizedAt: null,
  signedAt: null,
  updatedAt: new Date("2026-12-04T00:00:00Z"),
}));

const props = { companyId: "co1", ctx: {} as Ctx, folder: { name: "ZZ Test", url: null, checked: null } };

beforeEach(() => {
  vi.mocked(loadCompanyGenerated).mockReset();
});

describe("DocumentsTab order", () => {
  it("puts a newer generated document ahead of older vault files", async () => {
    vi.mocked(loadCompanyGenerated).mockResolvedValueOnce(THREE_GENERATED.slice(0, 1));
    const html = renderToStaticMarkup(await DocumentsTab(props));
    expect(html).toMatch(/<p data-order="true">generated-g1,v3,v2,v1<\/p>/);
  });
});

describe("DocumentsTab folder counts", () => {
  it("counts only the corporate secretarial category under that name", async () => {
    vi.mocked(loadCompanyGenerated).mockResolvedValueOnce([]);
    const first = renderToStaticMarkup(await DocumentsTab(props));
    expect(first).toContain("Corporate secretarial");
    expect(first).toMatch(/Corporate secretarial[\s\S]*?2 files/);
    expect(first).toMatch(/Generated[\s\S]*?0 files[\s\S]*?Signed documents/);

    vi.mocked(loadCompanyGenerated).mockResolvedValueOnce(THREE_GENERATED);
    const second = renderToStaticMarkup(await DocumentsTab(props));
    expect(second).toMatch(/Corporate secretarial[\s\S]*?2 files/);
    expect(second).toMatch(/Generated[\s\S]*?3 files[\s\S]*?Signed documents/);
  });

  it("calls the first row Treasury and counts that category", async () => {
    vi.mocked(loadCompanyGenerated).mockResolvedValueOnce([]);
    const html = renderToStaticMarkup(await DocumentsTab(props));
    expect(html).toMatch(/Treasury[\s\S]*?1 file/);
    expect(html).not.toContain("Statements");
  });

  it("leaves the Generated row out when the person may not see generated documents", async () => {
    vi.mocked(loadCompanyGenerated).mockResolvedValueOnce(null as never);
    const html = renderToStaticMarkup(await DocumentsTab(props));
    expect(html).not.toMatch(/>Generated</);
    expect(html).toContain("Signed documents");
  });

  // Regression: the tab read the newest 200 of each kind and said nothing, so a long history looked complete.
  it("says so, and does not give an exact count, when the vault holds more files than the tab read", async () => {
    vi.mocked(loadCompanyGenerated).mockResolvedValueOnce([]);
    vi.mocked(listVaultDocuments).mockResolvedValueOnce({ rows: [{ id: "v1", fileName: "ZZ minutes 1.pdf", category: "TREASURY", createdAt: new Date("2026-12-01T00:00:00Z"), pipelineStatus: "FILED_NOT_READ", financialStatus: null, uploadedByName: null }], total: 900 } as never);
    const html = renderToStaticMarkup(await DocumentsTab(props));
    expect(html).toContain("The newest documents of each kind are listed here");
    expect(html).toContain("1+ document");
  });

  const many = (count: number) => Array.from({ length: count }, (_, n) => ({ ...THREE_GENERATED[0]!, id: "g" + n }));

  // Regression: exactly 200 generated documents read "200+" though nothing was cut.
  it("gives an exact count of 200 generated documents when there are no more", async () => {
    vi.mocked(loadCompanyGenerated).mockResolvedValueOnce(many(200));
    vi.mocked(listGeneratedDocuments).mockResolvedValueOnce([]);
    const html = renderToStaticMarkup(await DocumentsTab(props));
    expect(html).toContain("203 documents");
    expect(html).not.toContain("203+");
    expect(html).toContain("200 files");
    expect(vi.mocked(listGeneratedDocuments).mock.calls.at(-1)?.[1]).toEqual({ companyId: "co1", limit: 1, page: 201 });
  });

  it("marks the counts of generated documents, and only those, when there are more than 200", async () => {
    vi.mocked(loadCompanyGenerated).mockResolvedValueOnce(many(200));
    vi.mocked(listGeneratedDocuments).mockResolvedValueOnce(many(1) as never);
    const html = renderToStaticMarkup(await DocumentsTab(props));
    expect(html).toContain("203+ documents");
    expect(html).toContain("200+ files");
    expect(html).toContain("2 files");
    expect(html).not.toContain("2+ files");
  });

  // Regression: past the read limit, the Treasury and Corporate secretarial counts looked exact but were too low.
  it("marks the vault folder counts when the vault was cut", async () => {
    vi.mocked(loadCompanyGenerated).mockResolvedValueOnce(THREE_GENERATED);
    vi.mocked(listVaultDocuments).mockResolvedValueOnce({ rows: [{ id: "v1", fileName: "ZZ UX TEST statement.pdf", category: "TREASURY", createdAt: new Date("2026-12-01T00:00:00Z"), pipelineStatus: "FILED_NOT_READ", financialStatus: null, uploadedByName: null }], total: 900 } as never);
    const html = renderToStaticMarkup(await DocumentsTab(props));
    expect(html).toContain("1+ files");
    expect(html).toContain("0+ files");
    expect(html).toContain("3 files");
    expect(html).not.toContain("3+ files");
  });

  it("asks the vault for up to 500 files", async () => {
    vi.mocked(loadCompanyGenerated).mockResolvedValueOnce([]);
    await DocumentsTab(props);
    expect(vi.mocked(listVaultDocuments).mock.calls.at(-1)?.[1]).toMatchObject({ companyId: "co1", limit: 500 });
  });
});

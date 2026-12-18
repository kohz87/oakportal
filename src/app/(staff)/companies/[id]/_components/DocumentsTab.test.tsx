import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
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
vi.mock("@/server/esigning/list-envelopes", () => ({ listEnvelopes: vi.fn(async () => ({ total: 7 })) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: vi.fn(async () => true) }));
vi.mock("@/server/sharepoint/load-clients-folder-name", () => ({ loadClientsFolderName: vi.fn(async () => "Clients") }));
vi.mock("@/server/sharepoint/load-sharepoint-connector", () => ({ loadSharePointConnector: vi.fn(async () => ({})) }));
vi.mock("../../_lib/load-if-permitted", () => ({ loadIfPermitted: async (load: () => Promise<unknown>) => load() }));
vi.mock("./documents/DocumentDropZone", () => ({ DocumentDropZone: () => null }));
vi.mock("./documents/RequestDocumentsButton", () => ({ RequestDocumentsButton: () => null }));
vi.mock("./documents/RequestsCard", () => ({ RequestsCard: () => null }));
vi.mock("./documents/VaultDocumentsTable", () => ({ VaultDocumentsTable: () => null }));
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
});

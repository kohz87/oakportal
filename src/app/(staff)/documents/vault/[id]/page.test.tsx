import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "./page";

const state = vi.hoisted(() => ({
  deletedAt: null as Date | null,
  reviewStatus: "APPROVED" as string,
  aiState: "ready" as string,
  noReading: false,
}));

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("not found");
  },
  useRouter: () => ({}),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => true }));
vi.mock("@/server/vault/get-vault-document", () => ({
  getVaultDocument: async () => ({
    document: {
      id: "d1",
      fileName: "Receipt 12.pdf",
      originalFileName: "Receipt 12.pdf",
      category: "ACCOUNTS_PAYABLE",
      subCategory: null,
      companyId: null,
      deletedAt: state.deletedAt,
      deletedReason: null,
      documentType: "PDF",
      uploadedByName: null,
      createdAt: new Date("2026-11-25T03:00:00Z"),
    },
    processing: { pipelineStatus: "EXTRACTION_DONE", pageCount: 1 },
    companyName: null,
    contacts: [],
    links: [],
    tags: [],
    pages: [],
    history: [],
    historyCut: false,
    duplicates: { status: "NONE", original: null, reason: null },
    file: null,
  }),
}));
vi.mock("@/server/vault/financial/get-financial-extraction", () => ({
  getFinancialExtraction: async () => (state.noReading ? null : { reviewStatus: state.reviewStatus, vendorName: null, documentNumber: null }),
}));
vi.mock("@/server/vault/load-financial-summaries", () => ({
  loadFinancialSummaries: async () => new Map([["d1", { status: state.reviewStatus }]]),
}));
vi.mock("@/server/vault/list-vault-documents", () => ({ listVaultDocuments: async () => ({ rows: [] }) }));
vi.mock("@/server/vault/list-vault-contact-options", () => ({ listVaultContactOptions: async () => [] }));
vi.mock("@/server/vault/get-vault-ai-state", () => ({ getVaultAiState: async () => state.aiState }));
vi.mock("../../../_shared/load-company-choices", () => ({ loadCompanyChoices: async () => [] }));
vi.mock("@/components/score/HandToScoreSlot", () => ({ HandToScoreSlot: () => null }));
vi.mock("../_components/financial/FinancialSection", () => ({ FinancialSection: () => null }));
vi.mock("./_components/VaultBinButton", () => ({ VaultBinButton: () => null }));
vi.mock("./_components/VaultMoreMenu", () => ({ VaultMoreMenu: () => null }));
vi.mock("./_components/VaultDetailTabs", () => ({ VaultDetailTabs: () => null }));
vi.mock("./_components/VaultDuplicateCard", () => ({ VaultDuplicateCard: () => null }));
vi.mock("./_components/VaultFileWithoutReadingButton", () => ({ VaultFileWithoutReadingButton: () => null }));
vi.mock("./_components/VaultMoveBackToReviewButton", () => ({ VaultMoveBackToReviewButton: () => null }));
vi.mock("./_components/VaultExtractedPanel", () => ({ VaultExtractedPanel: () => null }));
vi.mock("./_components/VaultHistoryList", () => ({ VaultHistoryList: () => null }));
vi.mock("./_components/VaultLinksPanel", () => ({ VaultLinksPanel: () => null }));
vi.mock("./_components/VaultSplitButton", () => ({ VaultSplitButton: () => null }));
vi.mock("./_components/VaultTagsPanel", () => ({ VaultTagsPanel: () => null }));
vi.mock("./_components/VaultViewer", () => ({ VaultViewer: () => null }));

async function render() {
  return renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "d1" }), searchParams: Promise.resolve({}) }));
}

beforeEach(() => {
  state.deletedAt = null;
  state.reviewStatus = "APPROVED";
  state.aiState = "ready";
  state.noReading = false;
});

describe("a vault document's status", () => {
  it("reads Approved once the reading is approved", async () => {
    const html = await render();
    expect(html).toContain(">Approved<");
    expect(html).not.toContain("Pending review");
  });

  it("reads Pending review while the reading is still in review", async () => {
    state.reviewStatus = "IN_REVIEW";
    const html = await render();
    expect(html).toContain("Pending review");
  });

  it("reads Approved for a binned file too", async () => {
    state.deletedAt = new Date("2026-12-01T03:00:00Z");
    const html = await render();
    expect(html).toContain(">Approved<");
    expect(html).not.toContain("Pending review");
  });
});

describe("a vault document's e-signing link", () => {
  it("brings Cancel back to the document", async () => {
    expect(await render()).toContain('href="/documents/esigning/new?doc=d1&amp;back=%2Fdocuments%2Fvault%2Fd1"');
  });
});

describe("a vault document when AI cannot be used", () => {
  it("says a default is needed when several AI connectors are on and none is the default", async () => {
    state.aiState = "needsDefault";
    state.noReading = true;
    const html = await render();
    expect(html).toContain("none is the default");
    expect(html).not.toContain("No AI connector is set up.");
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "./page";

const state = vi.hoisted(() => ({ doc: {} as Record<string, unknown> }));

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("not found");
  },
  useRouter: () => ({}),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ workspaceId: "w1" }) }));
vi.mock("@/server/generation/get-generated-document", () => ({
  getGeneratedDocument: async () => ({ document: state.doc, comments: [] }),
}));
vi.mock("@/server/generation/list-document-envelopes", () => ({ listDocumentEnvelopes: async () => [] }));
vi.mock("@/server/sharepoint/filing/get-document-filing", () => ({ getDocumentFiling: async () => null }));
vi.mock("./_lib/document-detail-pairs", () => ({ documentDetailPairs: () => [] }));
vi.mock("./_components/AddCommentForm", () => ({ AddCommentForm: () => null }));
vi.mock("./_components/DocumentEnvelopesCard", () => ({ DocumentEnvelopesCard: () => null }));
vi.mock("./_components/GeneratedMoreMenu", () => ({ GeneratedMoreMenu: () => null }));
vi.mock("./_components/CommentList", () => ({ CommentList: () => null }));
vi.mock("./_components/FinaliseForm", () => ({ FinaliseForm: () => null }));
vi.mock("./_components/GeneratedPdfPreview", () => ({ GeneratedPdfPreview: () => null }));
vi.mock("./_components/UnlockButton", () => ({ UnlockButton: () => null }));

async function render() {
  return renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "g1" }), searchParams: Promise.resolve({}) }));
}

beforeEach(() => {
  state.doc = {
    id: "g1",
    title: "Loan agreement",
    status: "FINALIZED",
    templateName: null,
    hasPdf: true,
    wordFile: null,
    signedPdf: false,
    printedOnDemand: false,
    finalizedAt: null,
    finalizedByName: null,
    vaultDocumentId: null,
    signedAt: null,
  };
});

describe("generated document page", () => {
  it("Send for e-signing on a finalised document returns to the document page", async () => {
    const html = await render();
    const href = /<a [^>]*href="([^"]*)"[^>]*>(?:<[^>]*>)*\s*Send for e-signing/.exec(html)?.[1];
    expect(href).toBe("/documents/esigning/new?generated=g1&amp;back=%2Fdocuments%2Fgenerated%2Fg1");
  });
});

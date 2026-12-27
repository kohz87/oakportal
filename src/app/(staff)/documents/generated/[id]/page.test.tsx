import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "./page";

const state = vi.hoisted(() => ({ doc: {} as Record<string, unknown>, menu: {} as Record<string, unknown>, mayUpdate: true, mayEnvelope: true, envelopes: [] as object[], letterOf: null as { id: string; canOpen: boolean } | null }));

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("not found");
  },
  redirect: (href: string) => {
    throw new Error("to " + href);
  },
  useRouter: () => ({}),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ workspaceId: "w1" }) }));
vi.mock("@/server/generation/get-generated-document", () => ({
  getGeneratedDocument: async () => ({ document: state.doc, comments: [] }),
}));
vi.mock("@/server/agreements/find-letter-agreement", () => ({ findLetterAgreement: async () => state.letterOf }));
vi.mock("@/server/generation/list-document-envelopes", () => ({ listDocumentEnvelopes: async () => state.envelopes }));
vi.mock("@/server/sharepoint/filing/get-document-filing", () => ({ getDocumentFiling: async () => null }));
vi.mock("./_lib/document-detail-pairs", () => ({ documentDetailPairs: () => [] }));
vi.mock("./_components/AddCommentForm", () => ({ AddCommentForm: () => null }));
vi.mock("./_components/DocumentEnvelopesCard", () => ({ DocumentEnvelopesCard: () => null }));
vi.mock("./_components/GeneratedMoreMenu", () => ({
  GeneratedMoreMenu: (props: Record<string, unknown>) => {
    state.menu = props;
    return null;
  },
}));
vi.mock("./_components/CommentList", () => ({ CommentList: () => null }));
vi.mock("./_components/FinaliseForm", () => ({ FinaliseForm: () => null }));
vi.mock("./_components/GeneratedPdfPreview", () => ({ GeneratedPdfPreview: () => null }));
vi.mock("./_components/UnlockButton", () => ({ UnlockButton: () => "UNLOCK BUTTON" }));
vi.mock("./_components/ArchiveToggleForm", () => ({ ArchiveToggleForm: () => "UNARCHIVE BUTTON" }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async (_ctx: unknown, resource: string, action: string) => (resource === "esigning" ? state.mayEnvelope : action !== "update" || state.mayUpdate) }));
vi.mock("@/server/generation/load-delete-blockers", () => ({
  loadDeleteBlockers: async () => new Map([["g1", { reason: "Used by an envelope, which is sent.", link: null }]]),
}));

async function render(query: Record<string, string> = {}) {
  return renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "g1" }), searchParams: Promise.resolve(query) }));
}

beforeEach(() => {
  state.mayUpdate = true;
  state.mayEnvelope = true;
  state.envelopes = [];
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

  // GH13: only "Send for e-signing" was there, which makes a second envelope beside the one that waits.
  it("has Continue draft as its main button while it is in an envelope that is not sent, and says what the other does", async () => {
    const main = (html: string) => html.match(/class="btn p"[^>]*>(?:<[^>]*>)*[^<]*/g)?.map((one) => one.split(">").at(-1));
    state.envelopes = [{ id: "e2", status: "SENT" }, { id: "e1", status: "DRAFT" }];
    const html = await render();
    expect(main(html)).toEqual(["Continue draft"]);
    expect(html).toContain('href="/documents/esigning/new?envelope=e1&amp;back=%2Fdocuments%2Fgenerated%2Fg1"');
    expect(html).toMatch(/href="\/documents\/esigning\/new\?generated=g1[^>]*>Start another envelope</);
    expect(html).toContain("makes a second one and leaves the draft as it is");
    state.doc.signedPdf = true;
    const signed = await render();
    expect(main(signed)).toEqual(["Download signed PDF"]);
    expect(signed).toContain("Continue draft");
    state.doc.signedPdf = false;
    state.mayEnvelope = false;
    expect(main(await render())).toEqual(["Send for e-signing"]);
    state.mayEnvelope = true;
    state.envelopes = [{ id: "e2", status: "SENT" }];
    expect(main(await render())).toEqual(["Send for e-signing"]);
  });

  const editLink = /<a class="btn p" href="\/documents\/generate\?document=g1"/;

  it("a draft opens at the last step of Generate documents, except for its comments and for somebody who may only read", async () => {
    state.doc.status = "DRAFT";
    await expect(render()).rejects.toThrow("to /documents/generate?document=g1");
    expect(await render({ comments: "1" })).toContain("Comments");
    state.mayUpdate = false;
    expect(await render()).toContain("Loan agreement");
    state.doc.status = "FINALIZED";
    state.mayUpdate = true;
    expect(await render()).toContain("UNLOCK BUTTON");
  });

  it("makes Edit the main button of a draft, a Word draft included", async () => {
    for (const wordFile of [false, true]) {
      state.doc.status = "DRAFT";
      state.doc.wordFile = wordFile;
      const html = await render({ comments: "1" });
      expect(html).toMatch(editLink);
      expect(html).toContain("Finalise it first");
      expect(html).not.toContain("UNLOCK BUTTON");
    }
  });

  it("makes Download signed PDF the one main button of a signed document, with sending again in the menu", async () => {
    state.doc.signedPdf = true;
    const html = await render();
    expect(html.match(/class="btn p"[^>]*>(?:<[^>]*>)*[^<]*/g)).toEqual(['class="btn p" href="/documents/generated/g1/file" download="">Download signed PDF']);
    expect(html).not.toContain("Send for e-signing");
    expect(html).not.toContain(">Download PDF<");
    expect(state.menu.sendAgainHref).toBe("/documents/esigning/new?generated=g1&back=%2Fdocuments%2Fgenerated%2Fg1");
  });

  it("keeps the plain download and gives the menu nothing to send again while a document is not signed, or archived", async () => {
    expect(await render()).toContain(">Download PDF<");
    expect(state.menu.sendAgainHref).toBeNull();
    Object.assign(state.doc, { status: "ARCHIVED", signedPdf: true });
    expect(await render()).toContain(">Download PDF<");
    expect(state.menu.sendAgainHref).toBeNull();
  });

  // Regression: before Render letter it said "Generate it again from Generate documents".
  it("sends the person who reads the comments of a letter that is not made yet to its agreement", async () => {
    state.letterOf = { id: "a1", canOpen: true };
    Object.assign(state.doc, { status: "DRAFT", hasPdf: false });
    const html = await render({ comments: "1" });
    expect(html).toContain('href="/money/agreements/a1"');
    expect(html).not.toContain("Generate documents");
    state.letterOf = null;
  });

  it("offers Unlock to edit, not Edit, on a finalised document", async () => {
    const html = await render();
    expect(html).toContain("UNLOCK BUTTON");
    expect(html).not.toContain("/g1/edit");
  });

  it("offers Unarchive on an archived document and says why nothing else is there", async () => {
    state.doc.status = "ARCHIVED";
    const html = await render();
    expect(html).toContain("UNARCHIVE BUTTON");
    expect(html).toContain("Unarchive it to edit or send it.");
    expect(html).not.toContain("Send for e-signing");
  });

  it("gives the menu the delete permission and what stops the delete", async () => {
    await render();
    expect(state.menu.canDelete).toBe(true);
    expect(state.menu.deleteBlocker).toEqual({ reason: "Used by an envelope, which is sent.", link: null });
  });
});

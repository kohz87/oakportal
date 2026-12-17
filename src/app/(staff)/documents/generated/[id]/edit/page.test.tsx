import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "./page";

vi.mock("@/lib/db/client", () => ({ db: {} }));

const mocks = vi.hoisted(() => ({ editable: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/server/generation/get-editable-document", () => ({ getEditableDocument: mocks.editable }));
vi.mock("next/navigation", () => ({ notFound: () => undefined }));
vi.mock("../_components/DocumentEditor", () => ({ DocumentEditor: () => "HTML EDITOR" }));
vi.mock("../_components/WordDocumentEditorLoader", () => ({ WordDocumentEditorLoader: () => "WORD EDITOR" }));

const base = { id: "g1", title: "ZZ UX TEST Letter", revision: 3, html: "<p>ZZ UX TEST text</p>", signed: false, isWord: false };

async function render(doc: Partial<typeof base> & { status: string }) {
  mocks.editable.mockResolvedValueOnce({ ...base, ...doc });
  return renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "g1" }) }));
}

describe("the edit page", () => {
  beforeEach(() => mocks.editable.mockReset());

  it("opens a Word draft in the Word editor, with a link to its Word file", async () => {
    const html = await render({ status: "DRAFT", isWord: true });
    expect(html).toContain("This is a Word file");
    expect(html).toContain('href="/documents/generated/g1/docx"');
    expect(html).toContain("WORD EDITOR");
    expect(html).not.toContain("Nothing to edit yet");
  });

  it("opens an HTML draft in the editor", async () => {
    expect(await render({ status: "DRAFT" })).toContain("HTML EDITOR");
  });

  it("says an archived document must be unarchived before it is edited", async () => {
    const html = await render({ status: "ARCHIVED" });
    expect(html).toContain("Unarchive it first");
    expect(html).not.toContain("HTML EDITOR");
  });

  it("offers Unlock to edit for a finalised document", async () => {
    const html = await render({ status: "FINALIZED" });
    expect(html).toContain("Unlock to edit");
    expect(html).not.toContain("HTML EDITOR");
  });
});

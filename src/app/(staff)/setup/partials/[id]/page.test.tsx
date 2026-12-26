import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "./page";

const mocks = vi.hoisted(() => ({ word: vi.fn(async (): Promise<unknown> => null), services: [] as string[], preview: "<p>Preview</p>" as string | null, can: true, getPartialDraft: vi.fn(), editorProps: [] as Record<string, unknown>[] }));

const doc = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Kopi Lane confidentiality wording." }] }] };
const partial = {
  id: "p1",
  name: "confidentiality",
  displayName: "Confidentiality",
  description: null,
  category: "AGREEMENT",
  version: 3,
  updatedAt: new Date("2026-11-25T03:24:00Z"),
  contentJson: doc,
};

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actor: "person" }) }));
vi.mock("@/server/templates/get-partial", () => ({ getPartial: async () => partial }));
vi.mock("@/server/templates/get-partial-draft", () => ({ getPartialDraft: mocks.getPartialDraft }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => mocks.can }));
vi.mock("@/server/templates/word-section/read-word-section-state", () => ({ readWordSectionState: mocks.word }));
vi.mock("@/server/templates/word-section/list-section-services", () => ({ listSectionServices: async () => mocks.services }));
vi.mock("../../_components/ConvertSectionButton", async () => {
  const { createElement } = await import("react");
  return { ConvertSectionButton: ({ reach }: { reach: string }) => createElement("button", { title: reach }, "Convert") };
});
vi.mock("@/server/templates/list-partials", () => ({ listPartials: async () => [] }));
vi.mock("@/server/templates/partial-preview-html", () => ({ partialPreviewHtml: () => mocks.preview }));
vi.mock("@/server/templates/templates-using-partial", () => ({ templatesUsingPartial: async () => [] }));
vi.mock("./_components/PartialEditor", async () => {
  const { createElement } = await import("react");
  return {
    PartialEditor: (props: { children?: unknown }) => {
      mocks.editorProps.push(props as Record<string, unknown>);
      return createElement("div", null, props.children as never);
    },
  };
});
vi.mock("./_components/PartialSaveButton", async () => {
  const { createElement } = await import("react");
  return { PartialSaveButton: () => createElement("span") };
});
vi.mock("./_components/PartialDraftRow", async () => {
  const { createElement } = await import("react");
  return { PartialDraftRow: () => createElement("span") };
});

describe("partial edit page subtitle", () => {
  beforeEach(() => {
    mocks.getPartialDraft.mockReset();
  });

  it("says the preview is the published version when a draft is open", async () => {
    mocks.getPartialDraft.mockResolvedValue({
      name: "confidentiality",
      displayName: "Confidentiality",
      description: null,
      category: "AGREEMENT",
      contentJson: doc,
      updatedAt: new Date("2026-11-26T01:00:00Z"),
    });
    const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "p1" }) }));
    expect(html).toContain("Published version 3, filled in with the first company");
  });

  it("gives the editor the partial's version and the draft's own save time", async () => {
    mocks.editorProps.length = 0;
    mocks.getPartialDraft.mockResolvedValue({ name: "confidentiality", displayName: null, description: null, category: "AGREEMENT", contentJson: doc, updatedAt: new Date("2026-11-26T01:00:00Z") });
    renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "p1" }) }));
    expect(mocks.editorProps[0]).toMatchObject({ version: 3, draftSavedAt: "2026-11-26T01:00:00.000Z" });
    mocks.getPartialDraft.mockResolvedValue(null);
    renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "p1" }) }));
    expect(mocks.editorProps[1]).toMatchObject({ version: 3, draftSavedAt: null });
  });

  it("says the preview is filled in with the first company when there is no draft", async () => {
    mocks.getPartialDraft.mockResolvedValue(null);
    const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "p1" }) }));
    expect(html).toContain("Filled in with the first company in the workspace");
  });
});

describe("a section that is still a Word file", () => {
  const draft = { name: "confidentiality", displayName: null, description: null, category: "AGREEMENT", contentJson: doc, updatedAt: new Date("2026-11-26T01:00:00Z") };
  const readable = { contentJson: doc, content: "<p>Wording from the file.</p>", placeholders: [], changes: [] };
  const show = async () => renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "p1" }) }));
  beforeEach(() => {
    mocks.getPartialDraft.mockReset().mockResolvedValue(null);
    mocks.editorProps.length = 0;
    mocks.services = ["ZZ UX TEST service"];
    mocks.can = true;
    mocks.preview = null;
  });

  it("shows the wording of the file with Convert, and no editor", async () => {
    mocks.word.mockResolvedValue(readable);
    const html = await show();
    expect(html).toContain("Wording from the file.");
    expect(html).toContain('title="Used by 1 service (ZZ UX TEST service)."');
    expect(mocks.editorProps).toHaveLength(0);
  });

  it("has no Convert for a person who may only look", async () => {
    mocks.word.mockResolvedValue(readable);
    mocks.can = false;
    expect(await show()).not.toContain("<button");
  });

  it("says why it can't be converted, above the editor to write it again", async () => {
    mocks.word.mockResolvedValue({ problem: "Its Word file has not been brought over from Oakcloud." });
    const html = await show();
    expect(html).toContain("Its Word file has not been brought over from Oakcloud.");
    expect(html).not.toContain("Convert");
    expect(mocks.editorProps).toHaveLength(1);
  });

  it("keeps an open draft in the editor beside Convert", async () => {
    mocks.word.mockResolvedValue(readable);
    mocks.getPartialDraft.mockResolvedValue(draft);
    expect(await show()).toContain("Convert it to publish the wording of the file. The draft below stays.");
    expect(mocks.editorProps).toHaveLength(1);
  });
});

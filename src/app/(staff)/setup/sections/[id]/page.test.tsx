import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SectionEditorProps } from "./_components/SectionEditor";
import type { WordSectionViewProps } from "./_components/WordSectionView";
import Page from "./page";

const mocks = vi.hoisted(() => ({ getPartialDraft: vi.fn(), partial: {} as Record<string, unknown>, actor: "person", can: true, word: null as unknown, users: new Map<string, unknown>() }));
vi.mock("next/navigation", () => ({ notFound: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actor: mocks.actor }) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => mocks.can }));
vi.mock("@/server/templates/get-partial", () => ({ getPartial: async () => mocks.partial }));
vi.mock("@/server/templates/get-partial-draft", () => ({ getPartialDraft: mocks.getPartialDraft }));
vi.mock("@/server/templates/library/list-library-sections", () => ({ listLibrarySections: async () => [{ id: "p1", name: "confidentiality", label: "Confidentiality" }, { id: "p2", name: "other", label: "Other" }] }));
vi.mock("@/server/templates/library/list-section-users", () => ({ listSectionUsers: async () => mocks.users }));
vi.mock("@/server/templates/partial-preview-html", () => ({ partialPreviewHtml: async () => "<p>Preview</p>" }));
vi.mock("@/server/templates/word-section/read-word-section-state", () => ({ readWordSectionState: async () => mocks.word }));
vi.mock("../../_components/ConvertSectionButton", async () => {
  const { createElement } = await import("react");
  return { ConvertSectionButton: ({ reach }: { reach: string }) => createElement("button", { title: reach }, "Convert") };
});
vi.mock("./_components/SectionEditor", () => ({ SectionEditor: () => null }));
vi.mock("./_components/WordSectionView", () => ({ WordSectionView: () => null }));

describe("the page of a section", () => {
  const doc = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Kopi Lane confidentiality wording." }] }] };
  const draft = { name: "confidentiality", displayName: "Confidentiality 2", description: null, category: "RESOLUTION", header: null, settings: null, contentJson: doc, updatedAt: new Date("2026-11-26T01:00:00Z") };
  const props = async () => ((await Page({ params: Promise.resolve({ id: "p1" }) })) as ReactElement<SectionEditorProps>).props;

  beforeEach(() => {
    Object.assign(mocks, { actor: "person", can: true, word: null, users: new Map() });
    mocks.getPartialDraft.mockReset().mockResolvedValue(null);
    mocks.partial = { id: "p1", name: "confidentiality", displayName: "Confidentiality", description: null, category: "OTHER", header: "CONFIDENTIALITY", settings: { use: "off" }, version: 3, content: "<p>ZZ</p>", contentJson: doc };
  });

  it("opens on the draft, with the published heading and settings where an older draft has none, and says what the preview shows", async () => {
    mocks.getPartialDraft.mockResolvedValue(draft);
    const seen = await props();
    expect(seen).toMatchObject({ title: "Confidentiality", version: 3, draftSavedAt: "2026-11-26T01:00:00.000Z", hasDraft: true });
    expect(seen.loaded).toMatchObject({ label: "Confidentiality 2", category: "RESOLUTION", header: "CONFIDENTIALITY", settings: { use: "off" } });
    expect(renderToStaticMarkup(seen.preview)).toContain("Published version 3, filled in with the first company");
  });

  it("opens on the published section when there is no draft, and does not offer it to itself", async () => {
    const seen = await props();
    expect(seen).toMatchObject({ version: 3, draftSavedAt: null, hasDraft: false, canUpdate: true, canDelete: true, sections: [{ name: "other", label: "Other" }] });
    expect(renderToStaticMarkup(seen.preview)).toContain("Filled in with the first company in the workspace");
  });

  it("a section kept only as HTML opens with those words, until it has a draft; a Word file has none to open", async () => {
    mocks.partial = { ...mocks.partial, contentJson: null, content: "<p>ZZ old</p><script>1</script>" };
    expect((await props()).oldText).toBe("<p>ZZ old</p>");
    mocks.getPartialDraft.mockResolvedValue(draft);
    expect((await props()).oldText).toBeNull();
    // A draft without words, as this page saved one when it opened such a section empty, does not hide them.
    mocks.getPartialDraft.mockResolvedValue({ ...draft, contentJson: { type: "doc", content: [{ type: "paragraph" }] } });
    expect((await props()).oldText).toBe("<p>ZZ old</p>");
    mocks.getPartialDraft.mockResolvedValue(null);
    mocks.partial = { ...mocks.partial, contentJson: { oakDoc: { sha256: "a", storageKey: "x", fileName: "a.docx" } }, content: '<p data-oakdoc-partial="true">Word-native partial.</p>' };
    expect((await props()).oldText).toBeNull();
  });

  describe("that is still a Word file", () => {
    const readable = { contentJson: doc, content: "<p>ZZ from the file.</p>", placeholders: [], changes: [] };
    const problem = "Its Word file has not been brought over from Oakcloud.";
    const html = (node: React.ReactNode) => renderToStaticMarkup(<>{node}</>);
    const view = async () => (await props()) as unknown as WordSectionViewProps;

    it("shows its wording with Convert and what is set about it, and names only the services the person may see", async () => {
      mocks.word = readable;
      mocks.users = new Map([["p1", { count: 1, templates: [], serviceCount: 1, services: ["ZZ service"] }]]);
      const seen = await view();
      expect(seen).toMatchObject({ html: "<p>Preview</p>", loaded: { header: "CONFIDENTIALITY", settings: { use: "off" } } });
      expect(html(seen.convert)).toContain('title="Used by 1 template and 1 service (ZZ service)."');
      mocks.users = new Map([["p1", { count: 1, templates: [], serviceCount: 1, services: [] }]]);
      expect(html((await view()).convert)).toContain('title="Used by 1 template and 1 service."');
    });

    it("has no Convert for a person who may only look, nor for an agent", async () => {
      mocks.word = readable;
      mocks.can = false;
      expect(await view()).toMatchObject({ convert: null, canDelete: false });
      Object.assign(mocks, { can: true, actor: "agent" });
      expect(await view()).toMatchObject({ convert: null, canDelete: false });
    });

    it("offers no editor to write it again while its file only can't be read just now, but keeps an open draft", async () => {
      mocks.word = { problem: "ZZ Try again in a moment.", tryAgain: true };
      expect(await view()).toMatchObject({ html: null, problem: "ZZ Try again in a moment.", convert: null });
      mocks.getPartialDraft.mockResolvedValue(draft);
      expect(await props()).toMatchObject({ hasDraft: true, word: { problem: "ZZ Try again in a moment.", tryAgain: true } });
    });

    it("that can't be converted shows a person who may only look the reason, and no editor", async () => {
      mocks.word = { problem };
      mocks.can = false;
      expect(await view()).toMatchObject({ html: null, problem, convert: null });
    });

    it("says why it can't be converted over the editor, and keeps an open draft beside Convert", async () => {
      mocks.word = { problem };
      expect((await props()).word).toEqual({ problem, tryAgain: false, convert: null });
      mocks.word = readable;
      mocks.getPartialDraft.mockResolvedValue(draft);
      const { word, loaded } = await props();
      expect(word!.problem).toBeNull();
      expect(html(word!.convert)).toContain("Convert");
      expect(loaded.label).toBe("Confidentiality 2");
    });
  });

  it("a person who may only look sees what is published, not somebody's draft", async () => {
    mocks.can = false;
    mocks.getPartialDraft.mockResolvedValue(draft);
    const seen = await props();
    expect(seen).toMatchObject({ canUpdate: false, hasDraft: false, draftSavedAt: null, loaded: { label: "Confidentiality" } });
    expect(renderToStaticMarkup(seen.preview)).toContain("Filled in with the first company");
  });

  it("an agent only reads it", async () => {
    mocks.actor = "agent";
    expect(await props()).toMatchObject({ canUpdate: false, canDelete: false });
  });
});

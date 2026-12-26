import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SectionEditorProps } from "./_components/SectionEditor";
import Page from "./page";

const mocks = vi.hoisted(() => ({ getPartialDraft: vi.fn(), partial: {} as Record<string, unknown>, actor: "person" }));
vi.mock("next/navigation", () => ({ notFound: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actor: mocks.actor }) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => true }));
vi.mock("@/server/templates/get-partial", () => ({ getPartial: async () => mocks.partial }));
vi.mock("@/server/templates/get-partial-draft", () => ({ getPartialDraft: mocks.getPartialDraft }));
vi.mock("@/server/templates/library/list-library-sections", () => ({ listLibrarySections: async () => [{ id: "p1", name: "confidentiality", label: "Confidentiality" }, { id: "p2", name: "other", label: "Other" }] }));
vi.mock("@/server/templates/library/list-section-users", () => ({ listSectionUsers: async () => new Map() }));
vi.mock("@/server/templates/partial-preview-html", () => ({ partialPreviewHtml: async () => "<p>Preview</p>" }));
vi.mock("./_components/SectionEditor", () => ({ SectionEditor: () => null }));

describe("the page of a section", () => {
  const doc = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Kopi Lane confidentiality wording." }] }] };
  const draft = { name: "confidentiality", displayName: "Confidentiality 2", description: null, category: "RESOLUTION", header: null, settings: null, contentJson: doc, updatedAt: new Date("2026-11-26T01:00:00Z") };
  const props = async () => ((await Page({ params: Promise.resolve({ id: "p1" }) })) as ReactElement<SectionEditorProps>).props;

  beforeEach(() => {
    mocks.actor = "person";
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
    expect(seen).toMatchObject({ version: 3, draftSavedAt: null, hasDraft: false, canUpdate: true, sections: [{ name: "other", label: "Other" }] });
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

  it("an agent only reads it", async () => {
    mocks.actor = "agent";
    expect((await props()).canUpdate).toBe(false);
  });
});

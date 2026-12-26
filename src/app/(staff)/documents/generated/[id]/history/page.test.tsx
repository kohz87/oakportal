import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "./page";

const state = vi.hoisted(() => ({ status: "DRAFT", kept: [] as object[], compared: {} as object, mayUpdate: true, actor: "person" }));
vi.mock("next/navigation", () => ({ notFound: () => undefined, useRouter: () => ({}), usePathname: () => "/", useSearchParams: () => new URLSearchParams() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actor: state.actor }) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => state.mayUpdate }));
vi.mock("@/server/generation/get-editable-document", () => ({ getEditableDocument: async () => ({ title: "ZZ UX TEST Minutes", status: state.status }) }));
vi.mock("@/server/generation/versions/list-document-versions", () => ({ listDocumentVersions: async () => state.kept }));
vi.mock("@/server/generation/versions/compare-document-versions", () => ({ compareDocumentVersions: async () => state.compared }));
vi.mock("./actions/restore-document-version-action", () => ({ restoreDocumentVersionAction: async () => ({}) }));

describe("a document's history page", () => {
  const row = (number: number, reason: string, savedByName: string | null, restoredFrom: number | null = null) => ({ number, reason, savedByName, restoredFrom, createdAt: new Date("2026-12-22T02:00:00Z") });
  const render = async (search: Record<string, string> = {}) => renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "g1" }), searchParams: Promise.resolve(search) }));
  const canRestore = (html: string) => /<button[^>]*>Restore version \d+<\/button>/.exec(html)?.[0].includes("disabled") === false;

  beforeEach(() => {
    Object.assign(state, {
      status: "DRAFT", mayUpdate: true, actor: "person",
      kept: [row(4, "restored", "Mei Ling Tan", 2), row(3, "remade", null), row(2, "saved", "Mei Ling Tan"), row(1, "before_history", null)],
      compared: { rows: [], changes: [], word: false, unreadable: [] },
    });
  });

  it("says who, when and what kind for each version, and what a restore would do", async () => {
    const html = await render({ version: "2" });
    for (const text of ["Version 4 · current", "Restored version 2", "Made again from the template", "A former user, ", "Before history began", "Version 2 would come back as version 5."]) expect(html).toContain(text);
    expect(canRestore(html)).toBe(true);
  });

  it("offers no restore of the current version, or of a document that is not a draft, and says why", async () => {
    const current = await render({ version: "4" });
    expect(current).toContain("This is the current version.");
    expect(canRestore(current)).toBe(false);
    state.status = "FINALIZED";
    expect(await render()).toContain("Only a draft can be restored. Unlock the document first.");
    expect(canRestore(await render())).toBe(false);
    state.status = "ARCHIVED";
    expect(await render()).toContain("Unarchive the document first.");
  });

  it("has no restore bar for someone who may only read, or for an agent", async () => {
    state.mayUpdate = false;
    expect(await render()).not.toContain("Restore version");
    Object.assign(state, { mayUpdate: true, actor: "agent" });
    expect(await render()).not.toContain("Restore version");
  });

  it("says a Word file is compared by its words, and names a version whose file is gone", async () => {
    state.compared = { rows: [], changes: [], word: true, unreadable: [] };
    expect(await render()).toContain("only its words are compared");
    state.compared = { rows: null, changes: [], word: true, unreadable: [2] };
    const html = await render({ version: "2" });
    expect(html).toContain("Missing, damaged or out of reach just now: version 2.");
    expect(canRestore(html)).toBe(false);
  });

  it("says so when no version is kept yet", async () => {
    state.kept = [];
    expect(await render()).toContain("No earlier versions yet");
  });
});

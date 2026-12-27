import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DraftBody } from "./DraftBody";

const letter = vi.hoisted(() => ({ of: null as { id: string; canOpen: boolean } | null }));

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/server/agreements/find-letter-agreement", () => ({ findLetterAgreement: async () => letter.of }));
vi.mock("@/server/generation/live/load-live-editor", () => ({ loadLiveEditor: async () => ({ number: 7 }) }));
vi.mock("../../generated/[id]/edit/_components/LiveEditor", () => ({ LiveEditor: ({ number, mended, dateNotice }: { number: number; mended: boolean; dateNotice: string | null }) => "LIVE EDITOR " + number + (mended ? " MENDED" : "") + (dateNotice ? " " + dateNotice : "") }));
vi.mock("../../generated/[id]/_components/DocumentEditor", () => ({ DocumentEditor: () => "HTML EDITOR" }));
vi.mock("../../generated/[id]/_components/WordDocumentEditorLoader", () => ({ WordDocumentEditorLoader: () => "WORD EDITOR" }));

const base = { id: "g1", title: "ZZ UX TEST Letter", revision: 3, html: "<p>ZZ UX TEST text</p>", isWord: false, companyId: "c1", live: null as object | null, mended: false, dateNotice: null as string | null, stops: [] as string[] };
const render = async (doc: Partial<typeof base>) => renderToStaticMarkup(await DraftBody({ ctx: { userId: "u" } as never, doc: { ...base, ...doc } as never }));

describe("the editor of a made draft", () => {
  it("is the one its text needs", async () => {
    expect(await render({ live: {} })).toBe("LIVE EDITOR 7");
    expect(await render({ live: {}, mended: true })).toBe("LIVE EDITOR 7 MENDED");
    // M1: another date was told as a mistake of the template.
    expect(await render({ live: {}, dateNotice: "ZZ date" })).toBe("LIVE EDITOR 7 ZZ date");
    expect(await render({})).toBe("HTML EDITOR");
    expect(await render({ html: "<p></p>" })).toContain("Nothing to edit yet");
  });

  // Regression: an agreement's letter not made yet sent the person to Generate documents, where it cannot be made.
  it("sends the person to the agreement for a letter that is not made yet, with a link only for who may open it", async () => {
    letter.of = { id: "a1", canOpen: true };
    const html = await render({ html: "" });
    expect(html).toContain("press Render letter");
    expect(html).toContain('href="/money/agreements/a1"');
    letter.of = { id: "a1", canOpen: false };
    expect(await render({ html: "" })).not.toMatch(/href=|Generate documents/);
    letter.of = null;
  });

  it("has what keeps the document from being finalised above it, once, whatever the editor", async () => {
    const stops = ["“ZZ Foot” was missing when ZZ UX TEST Letter was made."];
    for (const doc of [{ live: {}, stops }, { stops }, { isWord: true, html: "", stops }]) expect((await render(doc)).split("was missing when")).toHaveLength(2);
  });

  it("leads to the place in the text that stops it, where the text is on the page", async () => {
    const stops = ["“ZZ Foot” was not printed when ZZ UX TEST Letter was made: its text says “{{> zz-foot}}”."];
    expect(await render({ live: {}, stops })).toContain("Show the place");
    expect(await render({ stops })).toContain("Show the place");
    expect(await render({ isWord: true, html: "", stops })).not.toContain("Show the place");
    expect(await render({ stops: ["ZZ another reason."] })).not.toContain("Show the place");
    expect(await render({ live: {}, stops: ["The answer to “Bank” in ZZ UX TEST Letter says “{{> zz-bank}}”, which would print as it stands. Change it in the answer."] })).toContain("Show the answer");
  });

  it("is the Word editor for a Word document, with a link to its Word file", async () => {
    const html = await render({ isWord: true, html: "" });
    expect(html).toContain('href="/documents/generated/g1/docx"');
    expect(html).toContain("WORD EDITOR");
  });
});

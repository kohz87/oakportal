import fc from "fast-check";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { buildDocx } from "@/lib/docx/build-docx";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { templateInputSchema } from "@/server/templates/schemas";
import { makeLiveExample } from "../../../../tests/helpers/make-live-example";
import { expandWording } from "../library/expand-wording";
import { presetAsSections } from "../own-sections/preset-as-sections";
import { renderTemplateHtml } from "../render-template-html";
import { newSectionAttrs } from "../sections/new-section-attrs";
import type { TiptapNode } from "../tiptap-types";
import { findMissingNotices } from "./find-missing-notices";
import { strayLinks } from "./stray-links";

const RAW = /\{\{\s*(>|&gt;)/;
const line = (...texts: string[]): TiptapNode => ({ type: "paragraph", content: texts.map((text, i) => ({ type: "text", text, ...(i % 2 ? { marks: [{ type: "bold" }] } : {}) })) });
const section = (id: string, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), numbered: true }, content });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });
// Every name Oakcloud let a section have, which the migration keeps.
const name = fc.stringMatching(/^[A-Za-z][A-Za-z0-9_-]{0,12}$/);

// The ways a link stands in a text: alone on its line, with other spaces, in pieces, and where no section can print: among words, in a heading, a list or a table.
const WHOLE: ((name: string) => TiptapNode)[] = [(one) => line("{{> " + one + "}}"), (one) => line(" {{>" + one + " }} "), (one) => line("{{ > " + one + "}}"), (one) => line("{{> ", one, "}}")];
const STRAY: ((name: string) => TiptapNode)[] = [
  (one) => line("ZZ before {{> " + one + "}} after"),
  (one) => line("ZZ {{> ", one, "}}"),
  (one) => ({ type: "heading", attrs: { level: 2 }, content: line("{{> " + one + "}}").content }),
  (one) => ({ type: "bulletList", content: [{ type: "listItem", content: [line("{{> " + one + "}}")] }] }),
  (one) => ({ type: "table", content: [{ type: "tableRow", content: [{ type: "tableCell", content: [line("{{> " + one + "}}")] }] }] }),
  () => line("{{> ZZ two words}}"),
];
const place = fc.record({ name, how: fc.nat(WHOLE.length - 1), stray: fc.option(fc.nat(STRAY.length - 1), { nil: null }), state: fc.constantFrom("there", "there", "missing"), inner: fc.boolean() });

const made = fc.uniqueArray(place, { minLength: 1, maxLength: 4, selector: (one) => one.name }).map((places) => {
  const blockOf = ({ name: own, how, stray }: (typeof places)[number]) => (stray === null ? WHOLE[how]!(own) : STRAY[stray]!(own));
  const library = new Map<string, TiptapNode>(places.flatMap((one) => (one.state === "there" ? [[one.name, doc(line("Words of " + one.name + "."))]] : [])));
  // One section of the library that holds the others.
  const inside = places.filter((one) => one.inner);
  library.set("Zz_Outer-9", doc(line("Outer words."), ...inside.map(blockOf)));
  return { places, library, template: doc(...places.filter((one) => !one.inner).map((one, i) => section("s" + i, line("HEADING"), blockOf(one))), section("outer", line("{{> Zz_Outer-9}}"))) };
});

describe("the code of a section of the library", () => {
  it("never prints: its words or a notice stand there, in the preview, the PDF, a made document, its Word file and on the screen", async () => {
    await fc.assert(
      fc.asyncProperty(made, async ({ places, library, template }) => {
        const partials = [...library].map(([own, contentJson]) => ({ name: own, contentJson }));
        const preview = renderTemplateHtml({ contentJson: template, data: {}, partials, namesBlanks: true });
        const document = renderLiveHtml(makeLiveExample(template, {}, { partials: library }));
        const zip = await JSZip.loadAsync(await buildDocx({ title: "ZZ", bodyHtml: document, pageSize: "A4", margins: { top: 25, right: 20, bottom: 25, left: 20 }, headerHtml: "", footerHtml: "" }));
        const word = (await zip.file("word/document.xml")!.async("string")).replace(/<[^>]*>/g, "");
        const screen = JSON.stringify(expandWording([line("{{> Zz_Outer-9}}")], library));
        for (const print of [preview, document, word, screen]) expect(print).not.toMatch(RAW);
        for (const { name: own, stray, state } of places) {
          if (stray !== null) continue;
          for (const print of [preview, document, word]) expect(print).toContain(state === "there" ? "Words of " + own + "." : "[missing section: " + own + "]");
        }
        // What stands there for one that can't print is found again before a made document goes to anybody.
        const stopped = places.some((one) => one.stray !== null || one.state === "missing");
        expect(findMissingNotices(document).length > 0).toBe(stopped);
      }),
      { numRuns: 60 },
    );
  });

  it("where it can't print stops a publish, which names the section it stands in and the one it links", () => {
    fc.assert(
      fc.property(name, fc.nat(STRAY.length - 1), fc.nat(WHOLE.length - 1), (own, how, whole) => {
        const save = (block: TiptapNode) => templateInputSchema.safeParse({ name: "ZZ", category: "LETTER", pageSize: "A4", contentJson: doc(section("one", block)) });
        const stray = save(STRAY[how]!(own));
        expect(stray.success).toBe(false);
        expect(stray.error!.issues[0]!.message).toContain("“ZZ one”");
        expect(stray.error!.issues[0]!.message).toContain(strayLinks(doc(STRAY[how]!(own)))[0]!.name);
        expect(save(WHOLE[whole]!(own)).success).toBe(true);
      }),
    );
  });

  // How it came to the paper: an older template keeps its standard resolutions by id, whatever their names, and as sections of its own it links them by name.
  it("of a standard resolution with capitals prints its words once an older template is a list of sections", () => {
    const own = "Resolution_ZZ_Notice";
    const words = doc(line("ZZ words of the notice."));
    const clause = { id: "p1", reference: own, name: "ZZ Notice", doc: words, placeholders: [] };
    const slot: TiptapNode = { type: "oakSection", attrs: { ...newSectionAttrs("slot", "Resolutions", "on"), numbered: true, repeat: "resolutions" }, content: [line("{{resolution.heading}}"), line("{{resolution.wording}}")] };
    const { doc: turned } = presetAsSections(doc(slot), { subject: "", items: [{ id: "a", kind: "PARTIAL", partialId: "p1", heading: "NOTICE" }] }, new Map([["p1", clause]]));
    const html = renderTemplateHtml({ contentJson: turned, data: {}, partials: [{ name: own, contentJson: words }], namesBlanks: true });
    expect(JSON.stringify(turned)).toContain("{{> " + own + "}}");
    expect(html).toContain("ZZ words of the notice.");
    expect(html).not.toMatch(RAW);
  });
});

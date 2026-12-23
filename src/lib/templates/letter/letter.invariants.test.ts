import { getSchema } from "@tiptap/core";
import { Node as ProseNode } from "@tiptap/pm/model";
import fc from "fast-check";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { buildEditorExtensions } from "@/components/editor/editor-extensions";
import { buildDocx } from "@/lib/docx/build-docx";
import { pageFontOf } from "@/lib/templates/page-font-of";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import { sanitizeTemplateHtml } from "@/lib/templates/sanitize-template-html";
import { findTemplateDocProblem } from "@/lib/templates/sections/find-template-doc-problem";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { wrapMark } from "@/lib/templates/wrap-mark";
import { prepareDocumentBody } from "@/server/generation/prepare-document-body";
import { readEditableHtml } from "@/server/generation/read-editable-html";
import { DOCUMENT_FONTS, FONT_KEYS, type FontKey } from "./document-fonts";
import { fontKeyOf } from "./font-key-of";
import { FONT_SIZE_CSS } from "./font-size-css";
import { ownPageLetter } from "./own-page-letter";
import { stampLetter } from "./stamp-letter";

type Run = { font: FontKey | null; pt: number | null };
const run = fc.record({ font: fc.option(fc.constantFrom(...FONT_KEYS)), pt: fc.option(fc.integer({ min: 16, max: 72 }).map((halves) => halves / 2)) });
const pageLetter = fc.record({ font: fc.constantFrom(...FONT_KEYS), sizePt: fc.integer({ min: 16, max: 72 }).map((halves) => halves / 2), lineHeight: fc.integer({ min: 80, max: 300 }).map((n) => n / 100), afterPt: fc.integer({ min: 0, max: 360 }).map((n) => n / 10) });
const block = fc.record({ kind: fc.constantFrom("paragraph", "heading", "list", "table"), runs: fc.array(run, { minLength: 1, maxLength: 4 }) });

// Every run gets a word of its own, so it is found again wherever it goes.
function makeDoc(page: unknown, blocks: readonly { kind: string; runs: readonly Run[] }[]) {
  const words = new Map<string, Run>();
  const inline = (runs: readonly Run[]): TiptapNode[] => runs.flatMap((one, i) => {
    const word = "ZZ" + words.size + "Q";
    words.set(word, one);
    const node = { type: "text", text: word, ...(one.font || one.pt ? { marks: [{ type: "textStyle", attrs: { fontFamily: one.font, fontSize: one.pt ? one.pt + "pt" : null } }] } : {}) };
    // A space of the page's own between them keeps two of one look apart.
    return i > 0 ? [{ type: "text", text: " " }, node] : [node];
  });
  const content = blocks.map(({ kind, runs }): TiptapNode => {
    const para: TiptapNode = { type: "paragraph", content: inline(runs) };
    if (kind === "heading") return { type: "heading", attrs: { level: 2 }, content: para.content };
    if (kind === "list") return { type: "orderedList", content: [{ type: "listItem", content: [para] }] };
    return kind === "table" ? { type: "table", content: [{ type: "tableRow", content: [{ type: "tableCell", content: [para] }] }] } : para;
  });
  return { doc: { type: "doc", attrs: { page }, content } as TiptapNode, words };
}
const FORMAT = { pageSize: "A4" as const, margins: { top: 25, right: 20, bottom: 25, left: 20 }, headerHtml: "", footerHtml: "" };
const schema = getSchema(buildEditorExtensions({ sections: true }));

describe("the font and size of words", () => {
  it("any mix goes from the editor to the page and the Word file and is read back the same", async () => {
    await fc.assert(fc.asyncProperty(fc.option(pageLetter), fc.array(block, { minLength: 1, maxLength: 5 }), async (page, blocks) => {
      const { doc, words } = makeDoc(page, blocks);
      const stored = stampLetter(ProseNode.fromJSON(schema, doc).toJSON() as TiptapNode, "now");
      expect(findTemplateDocProblem(stored)).toBeNull();
      expect(stored.attrs?.page ?? null).toEqual(page);
      const html = renderTemplateHtml({ contentJson: stored, data: {}, partials: [] });
      expect(pageFontOf(html)).toEqual((page && ownPageLetter(page)) ?? "gelasio");
      const body = readEditableHtml(html);
      const zip = await JSZip.loadAsync(await buildDocx({ title: "ZZ", bodyHtml: body, pageFont: pageFontOf(html), follows: true, ...FORMAT }));
      const xml = await zip.file("word/document.xml")!.async("string");
      for (const [word, { font, pt }] of words) {
        const span = new RegExp('(<span style="([^"]*)">)?' + word).exec(body)?.[2] ?? "";
        expect(fontKeyOf(/font-family:([^;]+)/.exec(span)?.[1] ?? "")).toBe(font);
        expect(/font-size:([^;]+)/.exec(span)?.[1] ?? null).toBe(pt ? pt + "pt" : null);
        const properties = new RegExp("<w:r>((?:(?!</w:r>).)*)" + word).exec(xml)![1]!;
        expect(/w:ascii="([^"]*)"/.exec(properties)?.[1] ?? null).toBe(font && DOCUMENT_FONTS[font].label);
        expect(/<w:sz w:val="(\d+)"/.exec(properties)?.[1] ?? null).toBe(pt ? String(pt * 2) : null);
      }
      const styles = await zip.file("word/styles.xml")!.async("string");
      expect(styles).toContain('w:ascii="' + DOCUMENT_FONTS[page?.font ?? "georgia"].label + '"');
      expect(styles).toContain('<w:sz w:val="' + (page?.sizePt ?? 11) * 2 + '"/>');
    }), { numRuns: 60 });
  });

  it("nothing outside the list gets through a cleaner, whatever a style says", () => {
    const stacks: readonly string[] = FONT_KEYS.map((key) => DOCUMENT_FONTS[key].stack);
    const odd = fc.oneof(fc.string(), fc.constantFrom("Comic Sans MS", "Arial;position:fixed", "url(https://zz.example/a)", "expression(1)", "Arial,url(x)", "'Times New Roman'", '"Arial"', "\\41rial", "inherit", "7.5pt", "36.5pt", "10.25pt", "2em", "150%", "calc(9pt)", "-9pt", "999pt", "constructor", "__proto__"));
    const checkHtml = (html: string) => {
      for (const [, style] of html.matchAll(/style="([^"]*)"/g)) {
        for (const part of style!.split(";").filter(Boolean)) {
          const [name, value] = [part.slice(0, part.indexOf(":")), part.slice(part.indexOf(":") + 1)];
          expect(["font-family", "font-size", "color", "text-align", "margin-left", "text-indent", "display", "min-width", "break-before", "break-inside"]).toContain(name);
          if (name === "font-family") expect(stacks).toContain(value);
          if (name === "font-size") expect(value).toMatch(FONT_SIZE_CSS);
        }
      }
    };
    fc.assert(fc.property(odd, odd, (font, size) => {
      const quoted = (value: string) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
      const html = '<p style="font-family:' + quoted(font) + '"><span style="font-size:' + quoted(size) + ";font-family:" + quoted(font) + '">ZZ</span></p>';
      checkHtml(sanitizeTemplateHtml(html));
      checkHtml(sanitizeTemplateHtml(html, "now"));
      checkHtml(prepareDocumentBody(html));
      const mark = { type: "textStyle", attrs: { fontFamily: font, fontSize: size } };
      checkHtml(wrapMark("ZZ", mark));
      const text = { type: "text", text: "ZZ", marks: [mark] };
      if (!(FONT_KEYS as string[]).includes(font)) expect(findTemplateDocProblem({ type: "doc", content: [{ type: "paragraph", content: [text] }] })).not.toBeNull();
    }), { numRuns: 400 });
  });

  it("a font of the list stays however a browser writes it, and one without its list gets it", () => {
    for (const written of ["&quot;Liberation Serif&quot;, &quot;Times New Roman&quot;, serif", "'Times New Roman'", "Tinos", "times new roman,serif"]) {
      expect(prepareDocumentBody('<p><span style="color:#111111;font-family: ' + written + ';font-size:10.5pt">ZZ</span></p>')).toBe('<p><span style="color:#111111;font-family:' + DOCUMENT_FONTS.times.stack + ';font-size:10.5pt">ZZ</span></p>');
    }
  });

  it("a page font that is not of the list cannot be saved, and prints as the default if it is there", () => {
    const text = { type: "paragraph", content: [{ type: "text", text: "ZZ" }] };
    const good = { font: "arial", sizePt: 10, lineHeight: 1.15, afterPt: 0 };
    for (const bad of [{ ...good, font: "comic" }, { ...good, sizePt: 7 }, { ...good, sizePt: 10.2 }, { ...good, lineHeight: 9 }, { ...good, afterPt: -1 }, { ...good, more: 1 }, "arial", {}]) {
      const doc: TiptapNode = { type: "doc", attrs: { page: bad }, content: [text] };
      expect(findTemplateDocProblem(doc)).toMatch(/font/);
      expect(pageFontOf(renderTemplateHtml({ contentJson: doc, data: {}, partials: [] }))).toBe("gelasio");
    }
    expect(findTemplateDocProblem({ type: "doc", attrs: { page: good }, content: [text] })).toBeNull();
  });
});

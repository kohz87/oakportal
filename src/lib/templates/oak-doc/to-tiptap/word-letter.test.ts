import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { DOCUMENT_FONTS, FONT_KEYS, type FontKey } from "@/lib/templates/letter/document-fonts";
import { pageLetterOf } from "@/lib/templates/letter/page-letter-of";
import { findTemplateDocProblem } from "@/lib/templates/sections/find-template-doc-problem";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { wordSample } from "../../../../../tests/helpers/word-sample";
import { convertOakDoc } from "./convert-oak-doc";

const W = wordSample();
const font = (name: string) => '<w:rFonts w:ascii="' + name + '" w:hAnsi="' + name + '"/>';
const size = (pt: number) => '<w:sz w:val="' + pt * 2 + '"/>';
const style = (id: string, inside: string, attributes = 'w:type="paragraph"') => "<w:style " + attributes + ' w:styleId="' + id + '"><w:name w:val="' + id + '"/>' + inside + "</w:style>";
const defaults = (run: string, paragraph = "") => "<w:docDefaults><w:rPrDefault><w:rPr>" + run + "</w:rPr></w:rPrDefault><w:pPrDefault><w:pPr>" + paragraph + "</w:pPr></w:pPrDefault></w:docDefaults>";
const LONG = "ZZ the words most of this document is made of. ";

async function convert(body: string, styles: string | null, parts: Record<string, string> = {}, bundled: readonly FontKey[] = FONT_KEYS) {
  let id = 0;
  const { doc, notes } = await convertOakDoc(await W.file(body, {}, { ...(styles === null ? {} : { "word/styles.xml": "<w:styles NS>" + styles + "</w:styles>" }), ...parts }), () => "s" + ++id, bundled);
  expect(findTemplateDocProblem(doc)).toBeNull();
  const looks: Record<string, unknown> = {};
  const read = (node: TiptapNode): void => {
    if (node.type === "text") looks[node.text!.trim()] = node.marks?.find((mark) => mark.type === "textStyle")?.attrs ?? null;
    node.content?.forEach(read);
  };
  read(doc);
  return { doc, looks, page: pageLetterOf(doc), notes: notes.map((note) => note.code + ": " + note.what) };
}

describe("the font and size of a Word template", () => {
  it("the most used pair becomes the template's own, and only the words that differ are marked", async () => {
    const made = await convert(W.text(LONG) + W.p(W.run("small", size(8)) + W.run("other", font("Times New Roman")) + W.run("both", font("Georgia") + size(12))), defaults(font("Arial") + size(10)));
    expect(made.page).toEqual({ font: "arial", sizePt: 10, lineHeight: 1.15, afterPt: 0, kerning: false, spaces: "kept", lines: "word" });
    expect(made.looks).toEqual({ [LONG.trim()]: null, small: { fontFamily: null, fontSize: "8pt" }, other: { fontFamily: "times", fontSize: null }, both: { fontFamily: "georgia", fontSize: "12pt" } });
    expect(made.notes).toEqual([]);
  });

  it("comes from the file, then the ordinary style, the style it is based on, the character style and the run, the last one winning", async () => {
    const styles =
      defaults(font("Calibri") + size(9)) +
      style("Normal", "<w:rPr>" + font("Arial") + size(10) + "</w:rPr>", 'w:type="paragraph" w:default="1"') +
      style("Base", '<w:basedOn w:val="Normal"/><w:rPr>' + size(14) + "</w:rPr>") +
      style("Child", '<w:basedOn w:val="Base"/><w:rPr>' + font("Georgia") + "</w:rPr>") +
      style("Word", "<w:rPr>" + size(20) + "</w:rPr>", 'w:type="character"');
    const made = await convert(W.text(LONG) + W.p(W.run("child") + W.run("char", '<w:rStyle w:val="Word"/>') + W.run("own", '<w:rStyle w:val="Word"/>' + size(24)), '<w:pStyle w:val="Child"/>'), styles);
    expect(made.page).toMatchObject({ font: "arial", sizePt: 10 });
    expect(made.looks).toMatchObject({ child: { fontFamily: "georgia", fontSize: "14pt" }, char: { fontFamily: "georgia", fontSize: "20pt" }, own: { fontFamily: "georgia", fontSize: "24pt" } });
  });

  it("the fonts of the file's theme are the fonts it names there", async () => {
    const theme = '<a:theme xmlns:a="x"><a:themeElements><a:fontScheme><a:majorFont><a:latin typeface="Cambria"/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/></a:minorFont></a:fontScheme></a:themeElements></a:theme>';
    const made = await convert(W.text(LONG) + W.p(W.run("major", '<w:rFonts w:asciiTheme="majorHAnsi" w:ascii="Arial"/>')), defaults('<w:rFonts w:asciiTheme="minorHAnsi"/>' + size(11)), { "word/theme/theme1.xml": theme });
    expect(made.page).toMatchObject({ font: "calibri", sizePt: 11 });
    expect(made.looks.major).toEqual({ fontFamily: "cambria", fontSize: null });
  });

  it("a font or size Oakportal has not becomes the nearest, with one line in the report for each", async () => {
    const made = await convert(W.text(LONG) + W.p(W.run("odd", font("Garamond") + size(5)) + W.run("again", font("Garamond"))) + W.p(W.run("more", font("Garamond"))), defaults(font("Arial") + size(10)));
    expect(made.looks).toMatchObject({ odd: { fontFamily: "times", fontSize: "8pt" }, again: { fontFamily: "times", fontSize: null } });
    expect(made.notes).toEqual(["font: Text in Garamond prints in Times New Roman, the nearest font Oakportal has.", "font-size: Text of 5 pt prints at 8 pt."]);
  });

  it("letters are drawn together only where the file asks for it, from the size it names", async () => {
    const kern = async (run: string, more = "") => (await convert(W.text(LONG), defaults(font("Arial") + size(10) + run) + more)).page?.kerning;
    expect([await kern(""), await kern('<w:kern w:val="2"/>'), await kern('<w:kern w:val="28"/>'), await kern('<w:kern w:val="2"/>', style("Normal", '<w:rPr><w:kern w:val="0"/></w:rPr>', 'w:type="paragraph" w:default="1"'))]).toEqual([false, undefined, false, false]);
  });

  it("a heading keeps the size it has in Word", async () => {
    const styles = defaults(font("Arial") + size(10)) + '<w:style w:type="paragraph" w:styleId="H"><w:name w:val="heading 1"/><w:rPr><w:b/>' + size(12) + "</w:rPr></w:style>";
    const made = await convert(W.text("title", '<w:pStyle w:val="H"/>') + W.text(LONG), styles);
    expect(made.looks.title).toEqual({ fontFamily: null, fontSize: "12pt" });
  });

  it("the spacing most paragraphs have becomes the template's, and another paragraph keeps its own", async () => {
    const spaced = (text: string, attributes: string) => W.text(text, "<w:spacing " + attributes + "/>");
    const base = defaults(font("Arial") + size(10), '<w:spacing w:after="120" w:line="360" w:lineRule="auto"/>');
    const made = await convert(W.text(LONG) + W.text(LONG) + spaced("ZZ", 'w:after="0"'), base);
    expect(made.page).toMatchObject({ lineHeight: 1.73, afterPt: 6 });
    expect(made.notes).toEqual([]);
    expect(made.doc.content!.map((node) => node.attrs?.look)).toEqual([undefined, undefined, { after: 0 }]);
    expect((await convert(spaced(LONG, 'w:line="400" w:lineRule="exact"'), base)).page).toMatchObject({ lineHeight: 2, afterPt: 6 });
  });

  it("a file that says nothing about its look gives the template none", async () => {
    const made = await convert(W.text(LONG) + W.text("ZZ"), null);
    expect(made.doc).toEqual({ type: "doc", attrs: { margins: { top: 25.4, right: 25.4, bottom: 25.4, left: 25.4 }, emptyDetails: "nothing" }, content: [LONG, "ZZ"].map((text) => ({ type: "paragraph", content: [{ type: "text", text }] })) });
  });

  it("keeps the space above a paragraph apart from the one under it", async () => {
    const spaced = (attributes: string) => W.text(LONG, "<w:spacing " + attributes + "/>");
    const above = await convert(spaced('w:before="120"') + spaced('w:before="120"') + spaced('w:after="120"') + spaced('w:before="60" w:after="60"'), defaults(font("Arial") + size(10)));
    expect([above.page?.afterPt, above.notes]).toEqual([0, []]);
    expect(above.doc.content!.map((node) => node.attrs?.look)).toEqual([{ before: 6 }, { before: 6 }, { after: 6 }, { before: 9, after: 3 }]);
    const styled = await convert(W.text(LONG), defaults(font("Arial") + size(10), '<w:spacing w:after="40"/>') + style("Normal", '<w:pPr><w:spacing w:before="200"/></w:pPr>', 'w:type="paragraph" w:default="1"'));
    expect([styled.page?.afterPt, styled.doc.content![0]!.attrs?.look]).toEqual([2, { before: 10 }]);
    const far = await convert(spaced('w:before="9000" w:after="1000"'), defaults(font("Arial") + size(10)));
    expect([far.page?.afterPt, far.doc.content![0]!.attrs?.look, far.notes]).toEqual([36, { before: 400, after: 50 }, ["spacing-limit: The space above it, in points, was 450 in Word. It is 400 now, the nearest Oakportal has."]]);
  });

  describe("the spacing of text in tables", () => {
    const base = defaults(font("Arial") + size(10), '<w:spacing w:after="160"/>');
    const table = (cells: string[], id = "") => "<w:tbl>" + (id ? '<w:tblPr><w:tblStyle w:val="' + id + '"/></w:tblPr>' : "") + W.row(cells) + "</w:tbl>";
    const cells = (doc: TiptapNode) => doc.content!.at(-1)!.content![0]!.content!.map((cell) => cell.content![0]!.attrs?.look);
    const grid = style("Grid", '<w:pPr><w:spacing w:after="0"/></w:pPr>', 'w:type="table"');

    it("is kept where it differs from that of the page, also when the style of the table sets it", async () => {
      const own = await convert(W.text(LONG) + table([W.text("ZZ a", '<w:spacing w:after="0"/>'), W.text("ZZ b")]), base);
      expect([own.page?.afterPt, own.notes, cells(own.doc)]).toEqual([8, [], [{ after: 0 }, undefined]]);
      const styled = await convert(W.text(LONG) + table([W.text("ZZ a"), W.text("ZZ b")], "Grid"), base + grid);
      expect([styled.page?.afterPt, styled.notes, cells(styled.doc)]).toEqual([8, [], [{ after: 0 }, { after: 0 }]]);
      expect((await convert(W.text(LONG) + table([W.text("ZZ a")]), base + grid)).notes).toEqual([]);
    });

    it("is that of the page when all the text is in tables", async () => {
      const made = await convert(table([W.text(LONG), W.text("ZZ b")], "Grid"), base + grid);
      expect([made.page?.afterPt, made.notes]).toEqual([0, []]);
    });
  });

  it("in a file without styles, a few formatted words do not set the font of the rest, and most of them do", async () => {
    const few = await convert(W.text(LONG) + W.p(W.run("odd", font("Arial") + size(20))), null);
    expect([few.page, few.looks]).toEqual([null, { [LONG.trim()]: null, odd: { fontFamily: "arial", fontSize: "20pt" } }]);
    const many = await convert(W.p(W.run(LONG, font("Arial") + size(10))) + W.text("ZZ plain"), null);
    expect(many.page).toEqual({ font: "arial", sizePt: 10, lineHeight: 1.5, afterPt: 8 });
    expect(many.looks).toEqual({ [LONG.trim()]: null, "ZZ plain": { fontFamily: "georgia", fontSize: "11pt" } });
    const spaced = await convert(W.text(LONG, '<w:spacing w:before="40" w:after="60"/>') + W.text("ZZ"), null);
    expect([spaced.page?.afterPt, spaced.notes.length]).toEqual([3, 0]);
  });

  it("a font whose files are not on the server is kept, and the report says what prints until they are", async () => {
    const body = W.text(LONG) + W.p(W.run("other", font("Cambria")));
    const made = await convert(body, defaults(font("Calibri") + size(10)), {}, ["arial", "times", "georgia"]);
    expect([made.page?.font, made.looks.other]).toEqual(["calibri", { fontFamily: "cambria", fontSize: null }]);
    expect(made.notes).toEqual([
      "font-missing: Text in Calibri prints in Arial in the PDF, because the files of that font are not on this server.",
      "font-missing: Text in Cambria prints in Times New Roman in the PDF, because the files of that font are not on this server.",
    ]);
    expect((await convert(body, defaults(font("Calibri") + size(10)))).notes).toEqual([]);
  });

  it("whatever mix a file has, each word ends up in the font and size it had", async () => {
    const look = fc.record({ key: fc.constantFrom(...FONT_KEYS), pt: fc.integer({ min: 16, max: 72 }).map((halves) => halves / 2) });
    await fc.assert(fc.asyncProperty(look, fc.array(look, { minLength: 1, maxLength: 6 }), async (base, words) => {
      const body = words.map(({ key, pt }, i) => W.p(W.run("ZZ" + i, font(DOCUMENT_FONTS[key].label) + size(pt)))).join("") + W.text("ZZ base");
      const { looks, page } = await convert(body, defaults(font(DOCUMENT_FONTS[base.key].label) + size(base.pt)));
      const own = page ?? { font: "georgia", sizePt: 11 };
      [...words.map((one, i) => ["ZZ" + i, one] as const), ["ZZ base", base] as const].forEach(([word, { key, pt }]) => {
        const mark = looks[word] as { fontFamily: string | null; fontSize: string | null } | null;
        expect([mark?.fontFamily ?? own.font, mark?.fontSize ?? own.sizePt + "pt"]).toEqual([key, pt + "pt"]);
      });
    }), { numRuns: 80 });
  });
});

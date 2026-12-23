import { getSchema } from "@tiptap/core";
import { Node as ProseNode } from "@tiptap/pm/model";
import fc from "fast-check";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { buildEditorExtensions } from "@/components/editor/editor-extensions";
import { buildDocx } from "@/lib/docx/build-docx";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { LINE_SIZES } from "@/lib/templates/block-look/block-look-types";
import { FIELD_DATE_PATTERNS } from "@/lib/templates/field-look/date-patterns";
import { DEFAULT_MARGINS } from "@/lib/templates/template-page-css";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { readEditableHtml } from "@/server/generation/read-editable-html";
import { prepareTemplateWrite } from "@/server/templates/prepare-template-write";
import { sampleHtml } from "../../../../../scripts/migration/convert-word/sample-html";
import { makeLiveExample } from "../../../../../tests/helpers/make-live-example";
import { ARIAL_10 } from "../../../../../tests/helpers/printable-word";
import { wordSample } from "../../../../../tests/helpers/word-sample";
import { compareConvertedWords } from "./compare-converted-words";
import { convertOakDoc } from "./convert-oak-doc";
import { prepareWordCopy } from "./prepare-word-copy";
import { sampleFill } from "./sample-fill";

const W = wordSample();
const OF_DATE = [...FIELD_DATE_PATTERNS];
const SIDES = ["top", "left", "bottom", "right", "insideH", "insideV"];
const maybe = <T,>(one: fc.Arbitrary<T>) => fc.option(one);
const line = fc.record({ kind: fc.constantFrom("single", "double", "dotted", "dashed"), size: fc.constantFrom(...LINE_SIZES).map((pt) => pt * 8), gap: fc.nat(8) });
const spacing = fc.record({ before: maybe(fc.nat(600)), after: maybe(fc.nat(600)), line: maybe(fc.record({ rule: fc.constantFrom("auto", "exact", "atLeast"), size: fc.integer({ min: 240, max: 600 }) })), left: maybe(fc.nat(2000)), hanging: maybe(fc.nat(700)), over: maybe(line), under: maybe(line), align: maybe(fc.constantFrom("center", "right", "both")), stops: fc.uniqueArray(fc.integer({ min: 100, max: 8000 }), { maxLength: 3 }) });
const piece = fc.record({ as: fc.constantFrom("words", "words", "tab", "company.name", "custom.signed", "custom.note"), caps: fc.boolean(), bold: fc.boolean(), pt: maybe(fc.constantFrom(8, 9, 12)), date: fc.constantFrom(null, ...OF_DATE), letters: fc.constantFrom("", " · UPPERCASE", " · Title Case") });
const paragraph = fc.record({ spacing, pieces: fc.array(piece, { maxLength: 4 }) });
const table = fc.record({ lines: maybe(fc.subarray(SIDES)), room: maybe(fc.nat(200)), repeats: fc.boolean(), rows: fc.array(paragraph, { minLength: 1, maxLength: 3 }) });
const part = fc.oneof({ weight: 5, arbitrary: paragraph.map((one) => ({ is: "paragraph" as const, one })) }, { weight: 2, arbitrary: table.map((one) => ({ is: "table" as const, one })) }, { weight: 1, arbitrary: paragraph.map((one) => ({ is: "officers" as const, one })) }, { weight: 1, arbitrary: spacing.map((one) => ({ is: "resolutions" as const, one })) });

type Spacing = typeof spacing extends fc.Arbitrary<infer T> ? T : never;
type Paragraph = typeof paragraph extends fc.Arbitrary<infer T> ? T : never;
type Part = typeof part extends fc.Arbitrary<infer T> ? T : never;

function properties({ before, after, line: height, left, hanging, over, under, align, stops }: Spacing): string {
  const drawn = (side: string, one: Spacing["over"]) => (one ? "<w:" + side + ' w:val="' + one.kind + '" w:sz="' + one.size + '" w:space="' + one.gap + '" w:color="auto"/>' : "");
  return (
    (over || under ? "<w:pBdr>" + drawn("top", over) + drawn("bottom", under) + "</w:pBdr>" : "") +
    (stops.length > 0 ? "<w:tabs>" + [...stops].sort((a, b) => a - b).map((at) => '<w:tab w:val="left" w:pos="' + at + '"/>').join("") + "</w:tabs>" : "") +
    "<w:spacing" + (before === null ? "" : ' w:before="' + before + '"') + (after === null ? "" : ' w:after="' + after + '"') + (height ? ' w:line="' + height.size + '" w:lineRule="' + height.rule + '"' : "") + "/>" +
    "<w:ind" + (left === null ? "" : ' w:left="' + left + '"') + (hanging === null ? "" : ' w:hanging="' + hanging + '"') + "/>" + (align ? '<w:jc w:val="' + align + '"/>' : "")
  );
}
const inline = (pieces: Paragraph["pieces"]) =>
  pieces.map(({ as, caps, bold, pt, date, letters }, index) => {
    const format = (caps ? "<w:caps/>" : "") + (bold ? "<w:b/>" : "") + (pt ? '<w:sz w:val="' + pt * 2 + '"/>' : "");
    if (as === "tab") return "<w:r><w:tab/></w:r>";
    return as === "words" ? W.run("ZZ Mixed words " + index + " ", format) : W.field(as, "Field" + letters + (date && as === "custom.signed" ? " · " + date : ""), format);
  }).join("");
const block = (one: Paragraph) => W.p(inline(one.pieces), properties(one.spacing));

// One Word file of all these; resolutions can stand in only one place.
function bodyOf(parts: readonly Part[]): string {
  let typed = false;
  return parts.map((made) => {
    if (made.is === "paragraph") return block(made.one);
    if (made.is === "officers") return W.repeat("repeat.officers.secretary", block(made.one) + W.p(W.field("officer.name", "Name · UPPERCASE"))) + W.text("ZZ after");
    if (made.is === "resolutions") {
      if (typed) return "";
      typed = true;
      return W.control("resolution.items", W.text("[Resolutions]", properties(made.one)));
    }
    const { lines, room, repeats, rows } = made.one;
    const cells = (one: Paragraph) => W.row(["<w:tc><w:tcPr><w:tcW w:w=\"3000\" w:type=\"dxa\"/></w:tcPr>" + block(one) + "</w:tc>", "<w:tc><w:tcPr><w:tcW w:w=\"5000\" w:type=\"dxa\"/></w:tcPr>" + W.p(W.field("custom.cell")) + "</w:tc>"]);
    const borders = lines ? "<w:tblBorders>" + lines.map((side) => "<w:" + side + ' w:val="single" w:sz="4"/>').join("") + "</w:tblBorders>" : "";
    const margins = room === null ? "" : '<w:tblCellMar><w:left w:w="' + room + '" w:type="dxa"/><w:right w:w="' + room + '" w:type="dxa"/></w:tblCellMar>';
    const last = repeats ? W.repeat("repeat.directors", W.row([W.p(W.field("director.name")), W.text("ZZ")])) : "";
    return "<w:tbl><w:tblPr>" + borders + margins + '</w:tblPr><w:tblGrid><w:gridCol w:w="3000"/><w:gridCol w:w="5000"/></w:tblGrid>' + rows.map(cells).join("") + last + "</w:tbl>" + W.text("ZZ after");
  }).join("");
}
// A template as the editor hands it back, and as it is stored then.
function saved(doc: TiptapNode): TiptapNode {
  const opened = ProseNode.fromJSON(getSchema(buildEditorExtensions({ sections: true })), doc);
  opened.check();
  return prepareTemplateWrite(JSON.parse(JSON.stringify(opened.toJSON())) as TiptapNode).contentJson as TiptapNode;
}
const plain = (html: string) => html.replace(/<style>.*?<\/style>|<title>.*?<\/title>/gs, "").replace(/<(?:br|\/p|\/h\d|\/td|\/th|\/li)[^>]*>/g, " ").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, "");

describe("whatever mix of dates, capitals, spacing, lines, tables, resolutions and officers a Word file has", () => {
  it("it prints the same words both ways, also after opening and saving it in the editor, as a live document and as a Word file", async () => {
    await fc.assert(fc.asyncProperty(fc.array(part, { minLength: 1, maxLength: 5 }), async (parts) => {
      const bytes = await W.file(bodyOf(parts) + W.text("ZZ end"), {}, { "word/styles.xml": "<w:styles NS>" + ARIAL_10 + "</w:styles>" });
      let id = 0;
      const made = await convertOakDoc(bytes, () => "s" + ++id);
      // Lines between two paragraphs that meet at the edge of a section, and a tab in a line that is centred or set right, are told; nothing else is.
      const told = [...new Set(made.notes.map((note) => note.code))];
      const body = JSON.stringify(parts);
      expect(told.filter((code) => !(code === "section-edge" && /"kind"/.test(body)) && !(code === "tab" && /"(?:center|right)"/.test(body)))).toEqual([]);
      expect(await compareConvertedWords(bytes, made)).toMatchObject({ ran: true, same: true, untested: 0 });

      const doc = saved(made.doc);
      expect(saved(doc)).toEqual(doc);
      expect(await compareConvertedWords(bytes, { ...made, doc })).toMatchObject({ ran: true, same: true });
      const { fill, data } = sampleFill(await prepareWordCopy(bytes), made.fields, { when: "", values: {}, officers: 3 });
      // Not only the words: every space and line is as it was before the editor had it.
      const main = (html: string) => html.slice(html.indexOf("<main>"), html.indexOf("</main>")).replace("<main>", "");
      const before = main(sampleHtml(made, fill, data));
      const html = sampleHtml({ ...made, doc }, fill, data);
      expect(main(html)).toBe(before);

      const zip = await JSZip.loadAsync(await buildDocx({ title: "ZZ", pageSize: "A4", margins: DEFAULT_MARGINS, headerHtml: "", footerHtml: "", bodyHtml: readEditableHtml(html), follows: true }));
      const words = (await zip.file("word/document.xml")!.async("string")).replace(/<w:tab\/>|<w:br\/>/g, " ").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, "");
      expect(words).toBe(plain(html));

      // The sample rows hold what every list asks for; those of the records hold their own.
      const lists = Object.fromEntries(Object.entries(fill.items).map(([tag, items]) => [tag, items.map(({ values }, index) => ({ key: String(index + 1), values: Object.fromEntries(Object.entries(values).filter(([key]) => key.startsWith(tag === "repeat.directors" ? "director." : "officer."))) }))]));
      // A live field has its bold to itself, so the words are compared without; every block, space and line is the same.
      const blocks = (all: string) => all.replace(/<\/?(?:strong|em|u|s|span)\b[^>]*>/g, "");
      expect(blocks(renderLiveHtml(makeLiveExample(doc, { ...data, ...lists })))).toBe(blocks(before));
    }), { numRuns: 120 });
  }, 60_000);
});

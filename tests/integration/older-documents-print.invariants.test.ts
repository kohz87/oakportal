import { existsSync } from "node:fs";
import { getSchema } from "@tiptap/core";
import { Node as ProseNode } from "@tiptap/pm/model";
import fc from "fast-check";
import JSZip from "jszip";
import { beforeAll, describe, expect, it } from "vitest";
import { buildEditorExtensions } from "@/components/editor/editor-extensions";
import { htmlToBlocks } from "@/lib/diff/html-to-blocks";
import { buildDocx } from "@/lib/docx/build-docx";
import { liveChangeSummary } from "@/lib/live-doc/live-change-summary";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { stampLiveLetter } from "@/lib/live-doc/stamp-live-letter";
import { toggleSection } from "@/lib/live-doc/toggle-section";
import { embedPageFont } from "@/lib/pdf/embed-page-font";
import { chromePath } from "@/lib/pdf/chrome-path";
import { htmlBand } from "@/lib/pdf/html-band";
import { htmlToPdf } from "@/lib/pdf/html-to-pdf";
import { FONT_KEYS } from "@/lib/templates/letter/document-fonts";
import { letterRule } from "@/lib/templates/letter/letter-rule";
import { readLetter } from "@/lib/templates/letter/read-letter";
import { pageFontOf } from "@/lib/templates/page-font-of";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { documentLetterRule } from "@/server/generation/document-letter-rule";
import { editedDocumentHtml } from "@/server/generation/edited-document-html";
import { readStoredLive } from "@/server/generation/live/read-stored-live";
import { readEditableHtml } from "@/server/generation/read-editable-html";
import { wrapDocumentHtml } from "@/server/generation/wrap-document-html";
import { prepareTemplateWrite } from "@/server/templates/prepare-template-write";
import { BEFORE_LOOKS, BEFORE_MARGINS, knowsPrintBeforeFonts } from "../helpers/knows-print-before-fonts";
import { loadPrintBeforeFonts, type PrintBeforeFonts } from "../helpers/load-print-before-fonts";
import { makeLiveExample } from "../helpers/make-live-example";

// What an editor of before could store with words pasted into it: any size a page can name, though only whole ones printed.
const size = fc.constantFrom(null, "14px", "8pt", "9pt", "10.5pt", "11.5pt", "13.5pt", "60pt", "2em", "7.25pt", "999px");
const look = fc.record({ color: fc.constantFrom(null, "#1d4ed8", "red"), fontSize: size });
const run = fc.record({ look: fc.option(look), bold: fc.boolean(), kind: fc.constantFrom("text", "text", "ref") });
const block = fc.record({ kind: fc.constantFrom("paragraph", "heading", "list", "table"), runs: fc.array(run, { minLength: 1, maxLength: 4 }) });
const parts = fc.array(fc.record({ numbered: fc.boolean(), blocks: fc.array(block, { minLength: 1, maxLength: 3 }) }), { minLength: 1, maxLength: 3 });
type Parts = typeof parts extends fc.Arbitrary<infer T> ? T : never;
type Marks = "live" | "template";

function textOf(all: Parts, where: Marks): TiptapNode {
  let count = 0;
  const inline = ({ look: own, bold, kind }: Parts[number]["blocks"][number]["runs"][number]): TiptapNode => {
    const marks = [...(own ? [{ type: "textStyle", attrs: where === "live" ? own : { fontSize: own.fontSize } }] : []), ...(bold ? [{ type: "bold" }] : [])];
    const node: TiptapNode = kind === "ref" ? { type: "oakRef", attrs: { sectionId: "s0" } } : { type: "text", text: "ZZ" + ++count + " {{company.name}} & font-size:9pt. " };
    return marks.length > 0 ? { ...node, marks } : node;
  };
  const blockOf = ({ kind, runs }: Parts[number]["blocks"][number]): TiptapNode => {
    const paragraph: TiptapNode = { type: "paragraph", attrs: { textAlign: null }, content: runs.map(inline) };
    if (kind === "heading") return { type: "heading", attrs: { textAlign: null, level: 2 }, content: paragraph.content };
    if (kind === "list") return { type: "orderedList", attrs: { start: 1, type: null }, content: [{ type: "listItem", content: [paragraph] }] };
    return kind === "table" ? { type: "table", content: [{ type: "tableRow", content: [{ type: "tableCell", attrs: { colspan: 1, rowspan: 1, colwidth: null }, content: [paragraph] }] }] } : paragraph;
  };
  return { type: "doc", content: all.map(({ numbered, blocks }, i) => ({ type: "oakSection", attrs: { ...newSectionAttrs("s" + i, "ZZ part " + i, "on"), numbered }, content: blocks.map(blockOf) })) };
}
const without = (node: TiptapNode): TiptapNode => ({ ...node, ...(node.marks ? { marks: node.marks.filter(({ type }) => type !== "textStyle") } : {}), ...(node.content ? { content: node.content.map(without) } : {}) });
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const stored = (live: LiveDocument) => copy({ contentJson: live.doc, liveState: live.state });
// One more sentence at the end of the last part: an edit that touches nothing else.
function withEdit(doc: TiptapNode): TiptapNode {
  const next = copy(doc);
  next.content!.at(-1)!.content!.push({ type: "paragraph", attrs: { textAlign: null }, content: [{ type: "text", text: "ZZ edited." }] });
  return next;
}
// As an editor hands a text back: with every attribute its marks can have, and like words joined.
function throughEditor(doc: TiptapNode, where: Marks, build = buildEditorExtensions): TiptapNode {
  const schema = getSchema(build(where === "live" ? { live: { made: null, onField: () => undefined } } : { sections: true }));
  return copy(ProseNode.fromJSON(schema, doc).toJSON() as TiptapNode);
}

const PAGE = { title: "ZZ", pageSize: "A4" as const, margins: { top: 25, right: 20, bottom: 25, left: 20 } };
const BAND = { headerHtml: '<p style="font-size:9pt">ZZ head <span style="font-size:12px">small</span></p><ul><li style="font-size:8pt">ZZ</li></ul>', footerHtml: '<p style="text-align:center;font-size:8pt">ZZ foot</p>' };
async function partsOf(bytes: Uint8Array): Promise<Record<string, string>> {
  const zip = await JSZip.loadAsync(bytes);
  // The time it was made is in this one.
  const names = Object.keys(zip.files).filter((name) => !zip.files[name]!.dir && name !== "docProps/core.xml").sort();
  return Object.fromEntries(await Promise.all(names.map(async (name) => [name, await zip.file(name)!.async("string")] as const)));
}

// What the old Word file becomes: a line that ends in a line break inside a justified paragraph is no longer stretched, as in the PDF (INVARIANTS.md 313). One setting says so, only where there is such a line; nothing else changes.
function unstretched(before: Record<string, string>): Record<string, string> {
  const hasBreak = before["word/document.xml"]!.split(/(?=<w:p[ >])/).some((one) => one.includes('<w:jc w:val="both"/>') && one.includes("<w:br/>"));
  return hasBreak ? { ...before, "word/settings.xml": before["word/settings.xml"]!.replace("<w:compat>", "<w:compat><w:doNotExpandShiftReturn/>") } : before;
}

// What the old page becomes, counted from what the text is made of: a table that is all that repeats there has the rows of the next copy in it, for each of the two directors or resolutions of DATA (INVARIANTS.md 306, 313). Sections side by side that repeat for the same list print together, person by person. A copy on a page of its own stays a table; not a letter besides changes.
// isLive: a section with nothing but an empty line prints nothing in a live document, then as now, so what stands above and below it meets.
function joined(before: string, sections: { repeat: string | null; lines: { kind: string }[] }[], isLive = false): string {
  const runs: typeof sections = [];
  for (const { repeat, lines: all } of sections) {
    const lines = isLive && all.length === 1 && all[0]!.kind === "blank" ? [] : all;
    if (repeat && runs.at(-1)?.repeat === repeat) runs.at(-1)!.lines = [...runs.at(-1)!.lines, ...lines];
    else runs.push({ repeat, lines });
  }
  const goesOn = runs.flatMap(({ repeat, lines }) => {
    const tables = lines.filter(({ kind }) => kind === "table" || kind === "wideTable");
    return (repeat ? [false, true] : [false]).flatMap((isNext) => tables.map(() => isNext && lines.length === 1));
  });
  const [start, ...tables] = before.split("<table");
  expect(tables).toHaveLength(goesOn.length);
  return tables.reduce((all, table, at) => (goesOn[at] && !/^[^>]*break-before/.test(table) ? all.replace(/<\/tbody><\/table>\n$/, "") + table.replace(/^[^>]*><tbody>/, "") : all + "<table" + table), start!);
}

describe.runIf(knowsPrintBeforeFonts())("a document from before there were fonts, held against the code that made it", () => {
  let was: PrintBeforeFonts;
  beforeAll(async () => {
    was = await loadPrintBeforeFonts();
  }, 60_000);

  // The page, what Chrome is given, the blocks History compares, and the Word file.
  async function expectSamePrint(now: string, then: string) {
    expect(now).toBe(then);
    expect(embedPageFont(now)).toBe(was.embedPageFont(then));
    expect(htmlToBlocks(readEditableHtml(now))).toEqual(was.htmlToBlocks(was.readEditableHtml(then)));
    const word = await buildDocx({ ...PAGE, ...BAND, bodyHtml: readEditableHtml(now), pageFont: pageFontOf(now), follows: documentLetterRule(now) === "now" });
    const [made, before] = [await partsOf(word), await partsOf(await was.buildDocx({ ...PAGE, ...BAND, bodyHtml: was.readEditableHtml(then) }))];
    expect(Object.keys(made)).toEqual(Object.keys(before));
    for (const name of Object.keys(made)) expect(made[name]!.split(/(?=<w:p[ >])/), name).toEqual(before[name]!.split(/(?=<w:p[ >])/));
  }
  const page = (live: LiveDocument) => wrapDocumentHtml(renderLiveHtml(live), "gelasio", letterRule(live.doc, live));

  it("a live one prints the same as it is, saved without a change, after an edit elsewhere and with a section off and on", async () => {
    await fc.assert(fc.asyncProperty(parts, async (all) => {
      const plain = makeLiveExample(textOf(all.map((part) => ({ ...part, blocks: part.blocks.map((one) => ({ ...one, runs: one.runs.map((own) => ({ ...own, look: null })) })) })), "live"), { company: { name: "ZZ Kopi" } });
      // The words are pasted afterwards: the template had no sizes.
      const looks = all.flatMap(({ blocks }) => blocks.flatMap(({ runs }) => runs.map((own) => own.look)));
      const paste = (node: TiptapNode, at = { run: -1 }): TiptapNode => {
        if (node.type === "oakRef" || (node.type === "text" && node.text!.startsWith("ZZ"))) at.run++;
        const own = node.type === "text" || node.type === "oakRef" || node.type === "oakField" ? looks[at.run] : null;
        return { ...node, ...(own ? { marks: [{ type: "textStyle", attrs: { ...own } }, ...(node.marks ?? [])] } : {}), ...(node.content ? { content: node.content.map((child) => paste(child, at)) } : {}) };
      };
      const old = stored({ doc: throughEditor(paste(plain.doc), "live", was.buildEditorExtensions), state: plain.state });
      const then = (live: { contentJson: unknown; liveState: unknown }) => was.wrapDocumentHtml(was.renderLiveHtml(was.checkLiveJson(live)), "gelasio");
      const before = readStoredLive(old)!;
      await expectSamePrint(page(before), then(old));

      const same = stampLiveLetter(before, { doc: throughEditor(before.doc, "live"), state: before.state });
      expect(liveChangeSummary(before, same)).toMatchObject({ text: false, summary: "Saved without changes" });
      await expectSamePrint(page(readStoredLive(stored(same))!), then(old));

      const edited = stampLiveLetter(before, { doc: throughEditor(withEdit(before.doc), "live"), state: before.state });
      const editedThen = { ...old, contentJson: withEdit(old.contentJson as TiptapNode) };
      await expectSamePrint(page(readStoredLive(stored(edited))!), then(editedThen));
      // The code of before reads what is saved now as it was, too: it is still the same document.
      expect(then(stored(edited))).toBe(then(editedThen));

      if (all.length > 1) {
        const off = stampLiveLetter(before, toggleSection(before, "s0", false, "person"));
        const on = stampLiveLetter(off, toggleSection(off, "s0", true, "person"));
        expect(page(on)).toBe(then(old));
      }
    }), { numRuns: 60 });
  }, 120_000);

  it("one edited as HTML prints the same as it is and after an edit elsewhere, also when it was brought in with fonts of its own", async () => {
    const style = fc.array(fc.constantFrom("font-size:14px", "font-size:8pt", "font-size:10.5pt", "font-size:11.5pt", "font-family:Arial", "font-family:&quot;Times New Roman&quot;,serif", "font-size:2em", "color:#333333", "text-align:center"), { maxLength: 3 }).map((all) => all.join(";"));
    const tag = fc.constantFrom("p", "h2", "li", "td");
    const wrap: Record<string, [string, string]> = { p: ["", ""], h2: ["", ""], li: ["<ol>", "</ol>"], td: ["<table><tbody><tr>", "</tr></tbody></table>"] };
    const piece = fc.record({ tag, outer: style, inner: style, word: fc.constantFrom("ZZ words", "ZZ &amp; more") }).map(({ tag: name, outer, inner, word }) => wrap[name]![0] + "<" + name + ' style="' + outer + '"><span style="' + inner + '">' + word + "</span></" + name + ">" + wrap[name]![1]);
    await fc.assert(fc.asyncProperty(fc.array(piece, { minLength: 1, maxLength: 5 }), fc.constantFrom("georgia" as const, "gelasio" as const), fc.boolean(), async (pieces, font, isCleaned) => {
      const raw = pieces.join("");
      const old = was.wrapDocumentHtml(isCleaned ? was.prepareDocumentBody(raw) : raw, font);
      expect(readEditableHtml(old)).toBe(was.readEditableHtml(old));
      if (isCleaned) await expectSamePrint(old, old);
      const { content } = editedDocumentHtml(old, readEditableHtml(old) + "<p>ZZ edited.</p>");
      const then = was.wrapDocumentHtml(was.prepareDocumentBody(was.readEditableHtml(old) + "<p>ZZ edited.</p>"), was.pageFontOf(old));
      await expectSamePrint(content, then);
      // And after a second one.
      expect(editedDocumentHtml(content, readEditableHtml(content)).content).toBe(then);
    }), { numRuns: 150 });
  }, 120_000);

  it("a template prints and is stored the same, with its standard clauses, also after an edit elsewhere", async () => {
    await fc.assert(fc.asyncProperty(parts, parts, async (all, shared) => {
      // The template editor of before knew no sizes; a text that has them all the same still has to print as it did.
      const sized = textOf(all, "template");
      const old = throughEditor(without(sized), "template", was.buildEditorExtensions);
      for (const doc of [sized, old]) doc.content!.push({ type: "paragraph", attrs: { textAlign: null }, content: [{ type: "text", text: "{{> clause}}" }] });
      const partials = [{ name: "clause", contentJson: { type: "doc", content: textOf(shared, "template").content!.flatMap((one) => one.content!) } }];
      const data = { company: { name: "ZZ Kopi" }, today: "23 Dec 2026" };
      const print = (contentJson: unknown) => renderTemplateHtml({ contentJson, data, partials });
      const then = (contentJson: unknown) => was.renderTemplateHtml({ contentJson, data, partials });
      await expectSamePrint(print(old), then(old));
      await expectSamePrint(print(sized), then(sized));
      const edited = prepareTemplateWrite(throughEditor(withEdit({ ...readLetter(old), content: readLetter(old).content!.slice(0, -1) }), "template"), undefined, old);
      const editedThen = was.prepareTemplateWrite(withEdit({ ...old, content: old.content!.slice(0, -1) }));
      expect(edited.content).toBe(editedThen.content);
      expect(edited.contentJson).toEqual(editedThen.contentJson);
      await expectSamePrint(print(edited.contentJson), then(editedThen.contentJson));
    }), { numRuns: 60 });
  }, 120_000);

  it("the letterhead band of a page without a font of its own is the same", () => {
    for (const margins of [{ left: 20, right: 15 }, null]) expect(htmlBand(BAND.headerHtml, margins)).toBe(was.htmlBand(BAND.headerHtml, margins));
  });
});

// What a template could hold right before fields and blocks had looks: fonts, sizes, a page font, tables, lists, repeated sections and signature blocks.
const styled = fc.record({ fontFamily: fc.constantFrom(null, ...FONT_KEYS), fontSize: fc.constantFrom(null, "8pt", "10pt", "14.5pt") });
const words = fc.record({ look: fc.option(styled), bold: fc.boolean(), text: fc.constantFrom("ZZ words ", "{{company.name}}", " on {{meeting.date}}. ", "{{resolution.heading}}", "{{director.name}}", "{{director.address}}", "{{resolution.wording}}") });
const align = fc.constantFrom(null, "center", "right", "justify");
const line = fc.record({ kind: fc.constantFrom("paragraph", "heading", "bulletList", "orderedList", "table", "wideTable", "blank", "sign"), align, words: fc.array(words, { minLength: 1, maxLength: 3 }) });
const piece = fc.record({ numbered: fc.boolean(), pageBreakBefore: fc.boolean(), repeat: fc.constantFrom(null, null, "directors", "resolutions"), lines: fc.array(line, { minLength: 1, maxLength: 4 }) });
type Pieces = typeof piece extends fc.Arbitrary<infer T> ? T[] : never;
const pageLetter = fc.option(fc.record({ font: fc.constantFrom(...FONT_KEYS), sizePt: fc.constantFrom(9, 10, 12), lineHeight: fc.constantFrom(1, 1.15, 1.73), afterPt: fc.constantFrom(0, 6, 10) }));

describe.each([["fields and blocks had looks", BEFORE_LOOKS], ["pages had margins", BEFORE_MARGINS]].filter(([, commit]) => knowsPrintBeforeFonts(commit)))("a document from before %s of their own, held against the code that made it", (_what, commit) => {
  let was: PrintBeforeFonts;
  beforeAll(async () => {
    was = await loadPrintBeforeFonts(commit);
  }, 60_000);
  const DATA = {
    company: { name: "ZZ Kopi Lane Pte. Ltd." }, "meeting.date": "1 Dec 2026", today: "23 Dec 2026", "resolution.items": "ZZ SUBJECT\n## ZZ ONE\nZZ first.\nZZ line\n\nZZ paragraph\n## ZZ TWO\nZZ second.",
    "repeat.directors": ["ZZ Ang", "ZZ Tan"].map((name, index) => ({ key: String(index + 1), values: { "director.name": name } })),
  };
  const docOf = (pieces: Pieces, page: unknown): TiptapNode => {
    const inline = (one: (typeof pieces)[number]["lines"][number]["words"][number]): TiptapNode => {
      const marks = [...(one.look && (one.look.fontFamily || one.look.fontSize) ? [{ type: "textStyle", attrs: one.look }] : []), ...(one.bold ? [{ type: "bold" }] : [])];
      return { type: "text", text: one.text, ...(marks.length > 0 ? { marks } : {}) };
    };
    const blockOf = (one: (typeof pieces)[number]["lines"][number]): TiptapNode => {
      const paragraph: TiptapNode = { type: "paragraph", attrs: { textAlign: one.align }, ...(one.kind === "blank" ? {} : { content: one.words.map(inline) }) };
      if (one.kind === "heading") return { type: "heading", attrs: { textAlign: one.align, level: 2 }, content: paragraph.content };
      if (one.kind === "bulletList") return { type: one.kind, content: [{ type: "listItem", content: [paragraph] }, { type: "listItem", content: [paragraph] }] };
      if (one.kind === "orderedList") return { type: one.kind, attrs: { start: 1, type: null }, content: [{ type: "listItem", content: [paragraph] }] };
      if (one.kind === "sign") return { type: "oakSignature", attrs: { role: "ZZ Director", fields: ["signature", "name"] } };
      const cell = (type: string, colspan = 1, rowspan = 1): TiptapNode => ({ type, attrs: { colspan, rowspan, colwidth: null }, content: [paragraph] });
      if (one.kind === "wideTable") return { type: "table", content: [[cell("tableCell", 1, 2), cell("tableCell", 2)], [cell("tableCell"), cell("tableCell")], [cell("tableCell", 3)]].map((content) => ({ type: "tableRow", content })) };
      return one.kind === "table" ? { type: "table", content: [{ type: "tableRow", content: [cell("tableHeader"), cell("tableHeader")] }, { type: "tableRow", content: [cell("tableCell"), cell("tableCell")] }] } : paragraph;
    };
    return {
      type: "doc", ...(page ? { attrs: { page } } : {}),
      content: pieces.map(({ numbered, pageBreakBefore, repeat, lines }, i) => ({ type: "oakSection", attrs: { ...newSectionAttrs("s" + i, "ZZ part " + i, "on"), numbered, pageBreakBefore, repeat }, content: lines.map(blockOf) })),
    };
  };

  it("templates and live documents print, are stored and become Word files the same, also after opening and saving them now", async () => {
    await fc.assert(fc.asyncProperty(fc.array(piece, { minLength: 1, maxLength: 3 }), pageLetter, async (pieces, page) => {
      const old = was.prepareTemplateWrite(throughEditor(docOf(pieces, page), "template", was.buildEditorExtensions));
      const now = prepareTemplateWrite(throughEditor(old.contentJson as TiptapNode, "template"), undefined, old.contentJson as TiptapNode);
      expect(now.content).toBe(old.content);
      expect(now.contentJson).toEqual(old.contentJson);
      const html = renderTemplateHtml({ contentJson: now.contentJson, data: DATA, partials: [] });
      expect(html).toBe(joined(was.renderTemplateHtml({ contentJson: old.contentJson, data: DATA, partials: [] }), pieces));
      const word = { ...PAGE, ...BAND, bodyHtml: readEditableHtml(html), pageFont: pageFontOf(html), follows: documentLetterRule(html) === "now" };
      expect(pageFontOf(html)).toEqual(was.pageFontOf(html));
      expect(htmlToBlocks(word.bodyHtml)).toEqual(was.htmlToBlocks(word.bodyHtml));
      expect(await partsOf(await buildDocx(word))).toEqual(unstretched(await partsOf(await was.buildDocx(word))));

      const live = makeLiveExample(old.contentJson as TiptapNode, DATA);
      const then = joined(was.renderLiveHtml(was.checkLiveJson(stored(live))), pieces, true);
      expect(renderLiveHtml(live)).toBe(then);
      const saved = stampLiveLetter(live, { doc: throughEditor(live.doc, "live"), state: live.state });
      expect(liveChangeSummary(live, saved)).toMatchObject({ text: false, summary: "Saved without changes" });
      expect(renderLiveHtml(readStoredLive(stored(saved))!)).toBe(then);
    }), { numRuns: 60, examples: ([["paragraph", "resolutions"], ["table", "resolutions"], ["wideTable", "directors"]] as const).map(([kind, repeat]): [Pieces, null] => [[...(kind === "table" ? [{ numbered: false, pageBreakBefore: false, repeat, lines: [{ kind: "blank" as const, align: null, words: [] }] }] : []), { numbered: false, pageBreakBefore: false, repeat, lines: [{ kind, align: "justify", words: [{ look: null, bold: false, text: "{{resolution.wording}}" }] }] }], null]) });
  }, 120_000);

  it.runIf(existsSync(chromePath()))("is the very same PDF from Chrome, with a letterhead, justified words and a tab typed in the text", async () => {
    const long = "ZZ words of a letter\tthat go on for more than one line of the page, so that breaking lines is seen as well. ".repeat(4);
    const wordsOf = (text: string) => [{ look: null, bold: false, text }] as never;
    // The letterhead of a page without a font of its own is Arial since INVARIANTS.md 305, so that one is held without it.
    const pages = [[{ font: "times", sizePt: 10, lineHeight: 1.15, afterPt: 6 }, { header: BAND.headerHtml, footer: BAND.footerHtml }], [null, {}]] as const;
    for (const [page, band] of pages) {
      const old = docOf([{ numbered: true, pageBreakBefore: false, repeat: null, lines: [{ kind: "paragraph", align: "justify", words: wordsOf(long) }, { kind: "wideTable", align: null, words: wordsOf("ZZ cell") }, { kind: "bulletList", align: null, words: wordsOf(long) }] }], page);
      const html = renderTemplateHtml({ contentJson: old, data: DATA, partials: [] });
      const input = { ...PAGE, html, ...band };
      // Without the time it was made, which is in every PDF.
      const bytesOf = (pdf: Uint8Array) => Buffer.from(pdf).toString("latin1").replace(/\/(CreationDate|ModDate) ?\([^)]*\)/g, "").replace(/\/ID ?\[[^\]]*\]/g, "");
      const [now, then] = await Promise.all([htmlToPdf(input), was.htmlToPdf(input)]);
      expect(bytesOf(now) === bytesOf(then)).toBe(true);
    }
  }, 60_000);
});

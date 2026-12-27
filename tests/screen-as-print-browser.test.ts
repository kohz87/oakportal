import { existsSync } from "node:fs";
import fc from "fast-check";
import { PDFDict, PDFDocument, PDFName } from "pdf-lib";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildDocx } from "@/lib/docx/build-docx";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { chromePath } from "@/lib/pdf/chrome-path";
import { embedPageFont } from "@/lib/pdf/embed-page-font";
import { htmlToPdf } from "@/lib/pdf/html-to-pdf";
import { printedTextWidth } from "@/lib/templates/sheets/printed-text-width";
import { sheetBox } from "@/lib/templates/sheets/sheet-box";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { readEditableHtml } from "@/server/generation/read-editable-html";
import { wrapDocumentHtml } from "@/server/generation/wrap-document-html";
import JSZip from "jszip";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { makeLiveExample } from "./helpers/make-live-example";
import { openLiveScreen, type LiveScreenProps } from "./helpers/open-live-screen";
import { openTemplateScreen, type TemplateScreenProps } from "./helpers/open-template-screen";
import { readPdfPages } from "./helpers/read-pdf-pages";
import { readSheetPages } from "./helpers/read-sheet-pages";

const WORDS = "the company hereby resolves consideration under agreement directors shall authorised notwithstanding any of and to be".split(" ");
const words = (count: number, from = 0) => Array.from({ length: count }, (_, at) => WORDS[(at * 7 + from + Math.floor(at / 5)) % WORDS.length]).join(" ");
const line = (text: string): TiptapNode => ({ type: "paragraph", ...(text ? { content: [{ type: "text", text }] } : {}) });
const section = (id: string, attrs: Record<string, unknown>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { id, title: "ZZ " + id, use: "on", rule: null, numbered: false, pageBreakBefore: false, repeat: null, ...attrs }, content });
const table = (...rows: string[][]): TiptapNode => ({ type: "table", content: rows.map((cells) => ({ type: "tableRow", content: cells.map((text) => ({ type: "tableCell", attrs: { colspan: 1, rowspan: 1, colwidth: null }, content: [line(text)] })) })) });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", attrs: { letter: "now" }, content });
const letters = (text: string) => [...text.replace(/[\d.•]/g, "")].sort().join("");
const MARGINS = { top: 25, right: 20, bottom: 25, left: 20 };
const PEOPLE = { "repeat.directors": ["ZZ Ang", "ZZ Person with a much longer name " + words(6), "ZZ Tan"].map((name, at) => ({ key: "officer:" + at, values: { "director.name": name, "director.role": words(1 + at * 9, at) } })) };

// What only a real Chrome shows, on the sheets of the editors against the PDF: skipped when Chrome is not installed. No server and no network.
describe.skipIf(!existsSync(chromePath()))("headings, line breaks, tables for each person and the letterhead, on the screen as in the PDF", () => {
  let browser: Browser;
  let page: Page;
  let show: (props: LiveScreenProps) => Promise<void>;
  let template: Page;
  let openTemplate: (props: TemplateScreenProps) => Promise<void>;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    [page, template] = [await browser.newPage(), await browser.newPage()];
    for (const one of [page, template]) await one.setViewport({ width: 1440, height: 1000 });
    show = await openLiveScreen(page);
    openTemplate = (await openTemplateScreen(template)).open;
    await page.bringToFront();
  }, 60_000);
  afterAll(() => browser?.close());

  const htmlOf = (live: LiveDocument) => wrapDocumentHtml(renderLiveHtml(live), "gelasio", "now", null);
  const pdfOf = (live: LiveDocument, bands = {}) => htmlToPdf({ html: htmlOf(live), pageSize: "A4", margins: MARGINS, ...bands });
  const open = async (live: LiveDocument, letterhead?: { header: string; footer: string }) => {
    await show({ live, made: live, source: null, paper: { pageSize: "A4", margins: MARGINS, ...(letterhead ? { letterhead } : {}) } });
    return readSheetPages(page);
  };

  // Counterexample found: the heading of a resolution stood alone at the foot of a page.
  it("a heading never stands alone at the foot of a page, also before the next section, an empty line or the words for each person", async () => {
    const part = fc.record({ fill: fc.integer({ min: 150, max: 560 }), how: fc.constantFrom("numbered", "capitals", "bold", "heading", "section", "each", "blank"), body: fc.integer({ min: 30, max: 120 }) });
    await fc.assert(fc.asyncProperty(fc.array(part, { minLength: 1, maxLength: 4 }), async (parts) => {
      const bold = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text, marks: [{ type: "bold" }] }] });
      const made = parts.flatMap(({ fill, how, body }, at) => {
        const [title, own] = ["HEADQ" + "ABCD"[at], line("Bodyq" + "abcd"[at] + " " + words(body, at))];
        const head = how === "bold" ? bold(title.replace("HEADQ", "Headq")) : how === "heading" ? { type: "heading", attrs: { level: 2, textAlign: null }, content: [{ type: "text", text: title.replace("HEADQ", "Headq") }] } : line(title);
        const before = section("f" + at, {}, line(words(fill, at)));
        if (how === "section") return [before, section("h" + at, {}, head), section("b" + at, {}, own)];
        if (how === "each") return [before, section("h" + at, {}, head), section("b" + at, { repeat: "directors" }, line("Bodyq" + "abcd"[at] + " {{director.name}} " + words(body, at)))];
        return [before, section("h" + at, { numbered: how === "numbered" }, head, ...(how === "blank" ? [line("")] : []), own)];
      });
      const live = makeLiveExample(doc(...made), PEOPLE);
      const sheets = (await open(live)).map(({ text }) => text);
      const pages = await readPdfPages(await pdfOf(live));
      expect(sheets.map(letters)).toEqual(pages.map(letters));
      for (const all of [sheets, pages]) parts.forEach((_, at) => {
        const on = (text: string) => all.findIndex((one) => one.toLowerCase().includes(text + "abcd"[at]));
        expect(on("headq")).toBeGreaterThanOrEqual(0);
        expect(on("bodyq")).toBe(on("headq"));
      });
    }), { numRuns: 25, seed: 27 });
  }, 180_000);

  // Counterexample found: the editor drew an answer of two lines as one.
  it("an answer with line breaks has the lines it prints with, whichever sign ends them", async () => {
    for (const end of ["\n", "\r\n", "\r"]) {
      const live = makeLiveExample(doc(section("a", {}, line("Bank {{zzReason}} and more"))), { zzReason: ["First", "Second", "", "Fourth"].join(end) });
      await open(live);
      const tops = await page.$eval(".oak-field", (el) => {
        const text = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode() as Text;
        return ["First", "Second", "Fourth"].map((word) => {
          const range = document.createRange();
          range.setStart(text, text.data.indexOf(word));
          range.setEnd(text, text.data.indexOf(word) + 1);
          return range.getBoundingClientRect().top;
        });
      });
      const [first, second, fourth] = tops as [number, number, number];
      expect(second).toBeGreaterThan(first + 10);
      expect(Math.abs(fourth - second - 2 * (second - first))).toBeLessThan(1);
      const { items } = await (await (await getDocument({ data: await pdfOf(live), verbosity: 0 }).promise).getPage(1)).getTextContent();
      const at = (word: string) => items.flatMap((item) => ("str" in item && item.str.includes(word) ? [item.transform[5] as number] : []))[0]!;
      expect(((at("First") - at("Second")) * 96) / 72).toBeCloseTo(second - first, 0);
      expect(((at("First") - at("Fourth")) * 96) / 72).toBeCloseTo(fourth - first, 0);
    }
  }, 60_000);

  const cellsOf = (at: Page, within: string) => at.$$eval(within + " tr:not(.oak-room)", (rows) => {
    const left = rows[0]!.closest("table")!.getBoundingClientRect().left;
    return rows.map((row) => { const box = row.getBoundingClientRect(); return { cells: [...row.children].flatMap((cell) => { const own = cell.getBoundingClientRect(); return [own.left - left, own.right - left]; }), top: box.top, bottom: box.bottom }; });
  });
  const HEAD = table(["Name", "Role"]);
  const ROW = table(["{{director.name}}", "{{director.role}}"]);
  const shapes: [string, TiptapNode][] = [
    ["a table for each person", doc(section("a", {}, line("ZZ before")), section("r", { repeat: "directors" }, table(["Name", "{{director.name}}"], ["Role", "{{director.role}}"])), section("z", {}, line("ZZ after")))],
    ["a row for each person between a head and a total", doc(section("a", {}, line("ZZ before"), HEAD), section("r", { repeat: "directors" }, ROW), section("z", {}, table(["Total", "ZZ"]), line("ZZ after")))],
  ];

  // Counterexample found: made in the editor it printed as one table for each person, with a gap and columns of their own.
  it.each(shapes)("%s made in the editor is one table on the screen, in the PDF and in Word", async (_how, contentJson) => {
    const live = makeLiveExample(contentJson, PEOPLE);
    const html = renderLiveHtml(live);
    expect(html.match(/<table/g)).toHaveLength(1);
    await open(live);
    const drawn = await cellsOf(page, ".oak-paper");
    drawn.slice(1).forEach(({ top }, at) => expect(Math.abs(top - drawn[at]!.bottom), "row " + at).toBeLessThanOrEqual(1.5));
    for (const { cells } of drawn) cells.forEach((px, at) => expect(Math.abs(px - drawn[0]!.cells[at]!)).toBeLessThanOrEqual(1));
    const paper = await browser.newPage();
    await paper.setContent(embedPageFont(htmlOf(live)));
    await paper.addStyleTag({ content: "main{width:" + sheetBox({ pageSize: "A4", margins: MARGINS, own: false, textWidthMm: printedTextWidth("A4", MARGINS, "gelasio") }).textWidth + "px}" });
    await paper.evaluate(() => document.fonts.ready.then(() => undefined));
    const printed = await cellsOf(paper, "body");
    await paper.close();
    expect(drawn).toHaveLength(printed.length);
    for (const [at, { cells }] of drawn.entries()) cells.forEach((px, i) => expect(Math.abs(px - printed[at]!.cells[i]!)).toBeLessThanOrEqual(1));
    const word = await (await JSZip.loadAsync(await buildDocx({ title: "ZZ", pageSize: "A4", margins: MARGINS, headerHtml: "", footerHtml: "", bodyHtml: readEditableHtml(htmlOf(live)), pageFont: "gelasio", follows: true }))).file("word/document.xml")!.async("string");
    expect(word.match(/<w:tbl>/g)).toHaveLength(1);
    // The template's own sheets draw it as one table too.
    await template.bringToFront();
    await openTemplate({ contentJson });
    await readSheetPages(template);
    const own = await cellsOf(template, ".oak-paper");
    await page.bringToFront();
    own.slice(1).forEach(({ top }, at) => expect(Math.abs(top - own[at]!.bottom), "row " + at).toBeLessThanOrEqual(1.5));
    for (const { cells } of own) cells.forEach((px, at) => expect(Math.abs(px - own[0]!.cells[at]!)).toBeLessThanOrEqual(1));
  }, 90_000);

  // Counterexample found: the letterhead of a document without a font of its own had the server's own font in the PDF and Arial on the screen.
  it("the letterhead and the footer have the font in the PDF that they have on the screen", async () => {
    const live = makeLiveExample(doc(section("a", {}, line("ZZ"))), {});
    const letterhead = { header: "<p>ZZhead Letterhead of many words</p>", footer: "<p>ZZfoot</p>" };
    await open(live, letterhead);
    const shown = await page.evaluate(() => [...document.querySelectorAll(".oak-sheet")].flatMap((sheet) => [...sheet.shadowRoot!.querySelectorAll("*")]).filter((el) => /^ZZ(?:head|foot)/.test(el.textContent!) && el.children.length === 0).map((el) => getComputedStyle(el).fontFamily));
    expect(shown).toHaveLength(2);
    for (const family of shown) expect(family).toMatch(/^"?Liberation Sans/);
    const pdf = await PDFDocument.load(await pdfOf(live, letterhead));
    const fonts = pdf.context.enumerateIndirectObjects().flatMap(([, one]) => (one instanceof PDFDict && one.has(PDFName.of("BaseFont")) ? [String(one.get(PDFName.of("BaseFont"))).replace(/^\/(?:[A-Z]{6}\+)?/, "")] : []));
    expect([...new Set(fonts)].sort()).toEqual(["Gelasio-Regular", "LiberationSans"]);
  }, 60_000);
});

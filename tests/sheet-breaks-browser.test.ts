import { existsSync } from "node:fs";
import fc from "fast-check";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { arrangePeople } from "@/lib/live-doc/people/arrange-people";
import { chromePath } from "@/lib/pdf/chrome-path";
import { htmlToPdf } from "@/lib/pdf/html-to-pdf";
import { FONT_KEYS } from "@/lib/templates/letter/document-fonts";
import { pageLetterOf } from "@/lib/templates/letter/page-letter-of";
import { ownMarginsOf } from "@/lib/templates/margins/own-margins-of";
import { joinNumberedParts } from "@/lib/templates/sections/parts/join-numbered-parts";
import { sheetBox } from "@/lib/templates/sheets/sheet-box";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { wrapDocumentHtml } from "@/server/generation/wrap-document-html";
import { cutTableSections } from "./helpers/cut-table-sections";
import { makeLiveExample } from "./helpers/make-live-example";
import { openLiveScreen, type LiveScreenProps } from "./helpers/open-live-screen";
import { readPdfPages } from "./helpers/read-pdf-pages";
import { readSheetPages } from "./helpers/read-sheet-pages";

const WORDS = "the company hereby resolves consideration under agreement directors shall authorised notwithstanding any of and to be ZZ".split(" ");
// Addresses and names without a space, which the PDF breaks in a narrow column and leaves whole in a wide one.
const LONGS = ["zz.person.with.a.long.name@example.test", "https://zz.example.test/reports/2026/annual-returns/board_papers/final", "Zz" + "abcdefghij".repeat(7), "{{zzMail}}", "({{zzMail}})", "{{zzMail}}/{{zzVenue}}"];
const DATA = { zzVenue: "10 Kopi Lane", zzMail: "zz.accounts.of.the.whole.group@subsidiary.example.test", company: { name: "ZZ Kopi Lane Holdings Pte. Ltd." }, "repeat.directors": Array.from({ length: 17 }, (_, at) => ({ key: "officer:" + at, values: { "director.name": "ZZ Person" + " Longer".repeat(at % 4), "director.email": "zz.person." + "of.the.group.".repeat(at % 3) + "n@example.test" } })), zzLong: Array.from({ length: 150 }, (_, at) => WORDS[(at * 5) % WORDS.length]).join(" ") };
const words = (minLength: number, maxLength: number) => fc.array(fc.constantFrom(...WORDS), { minLength, maxLength }).map((all) => all.join(" "));
const paragraph = (min: number, max: number) =>
  fc.tuple(words(min, max), fc.constantFrom("", "", "", " {{company.name}} ZZ", " {{zzLong}}"), fc.constantFrom(null, "justify"), fc.constantFrom(null, null, null, "8pt", "14pt")).map(([text, field, textAlign, fontSize]): TiptapNode => ({
    type: "paragraph",
    attrs: { textAlign },
    content: [{ type: "text", text: text + field, ...(fontSize ? { marks: [{ type: "textStyle", attrs: { fontSize } }] } : {}) }],
  }));
const long = fc.tuple(words(0, 4), fc.constantFrom(...LONGS), words(0, 4), fc.boolean()).map(([before, word, after, isBold]): TiptapNode => {
  // Now and then with other letters in its first part.
  const [start, rest] = isBold && !word.includes("{{") ? [word.slice(0, 12), word.slice(12)] : ["", word];
  return { type: "paragraph", content: [...(start ? [{ type: "text", text: (before + " " + start).trim(), marks: [{ type: "bold" }] }] : []), { type: "text", text: ((start ? "" : before + " ") + rest + " " + after).trim() }] };
});
const cell = (max: number) => fc.array(fc.oneof({ weight: 6, arbitrary: paragraph(1, max) }, { weight: 1, arbitrary: long }), { minLength: 1, maxLength: 2 }).map((content): TiptapNode => ({ type: "tableCell", content }));
const block: fc.Arbitrary<TiptapNode> = fc.oneof(
  { weight: 11, arbitrary: paragraph(3, 110) },
  { weight: 1, arbitrary: long },
  { weight: 2, arbitrary: fc.tuple(fc.integer({ min: 1, max: 3 }), words(3, 6)).map(([level, text]) => ({ type: "heading", attrs: { level }, content: [{ type: "text", text }] })) },
  { weight: 3, arbitrary: fc.tuple(fc.constantFrom("bulletList", "orderedList"), fc.array(paragraph(3, 50), { minLength: 2, maxLength: 6 })).map(([type, items]) => ({ type, content: items.map((one) => ({ type: "listItem", content: [one] })) })) },
  { weight: 3, arbitrary: fc.array(fc.tuple(cell(60), cell(30), cell(3)), { minLength: 1, maxLength: 6 }).map((rows) => ({ type: "table", content: rows.map((content) => ({ type: "tableRow", content })) })) },
  { weight: 1, arbitrary: fc.constant({ type: "oakSignature", attrs: { role: "Director", fields: ["signature", "name", "date"], purpose: null, place: null } }) },
  { weight: 1, arbitrary: fc.constant({ type: "horizontalRule" }) },
);
// A table with a row for each director, which the editor holds in pieces and the PDF prints as one.
const cutTable = fc.record({
  numbered: fc.boolean(),
  head: fc.tuple(words(1, 3), words(1, 12), words(1, 3)).map((all): string[] => all),
  row: fc.tuple(fc.constantFrom("{{director.name}}", "{{director.name}} ZZ"), words(1, 40), fc.constantFrom("{{director.email}}", "{{director.email}} {{director.name}}", "ZZ", ...LONGS.slice(0, 3))).map((all): string[] => all),
  total: fc.option(words(1, 14)),
  widths: fc.constantFrom<(number | null)[]>([null, null, null], [null, null, null], [90, 200, 190], [90, null, null]),
});
const section = fc.record({ numbered: fc.boolean(), pageBreakBefore: fc.integer({ min: 0, max: 4 }).map((one) => one === 0), content: fc.array(block, { minLength: 1, maxLength: 7 }) });
// An inch is a whole number of points and of pixels, where a page of Letter and one of A4 are rounded differently.
const side = (min: number, max: number) => fc.oneof(fc.integer({ min, max }), fc.constantFrom(12.7, 25.4));
const margins = fc.oneof({ weight: 3, arbitrary: fc.record({ top: side(15, 40), right: side(12, 32), bottom: side(15, 35), left: side(12, 32) }) }, { weight: 1, arbitrary: fc.constant({ top: 25.4, right: 25.4, bottom: 25.4, left: 25.4 }) });
const letter = fc.record({ font: fc.constantFrom(...FONT_KEYS), sizePt: fc.constantFrom(9, 10, 11, 12.5), lineHeight: fc.constant(1.15), afterPt: fc.constant(6) });
const LETTERHEAD = { header: '<p style="text-align:center">ZZ UX TEST Letterhead' + "<br>line".repeat(6) + "</p>", footer: "<p>ZZfoot</p>" };
// A PDF gives no letter for a bullet, and its text has the numbers of a list or a section in it where the screen draws them. The order of cells beside each other may differ too: the same letters on the same page is what counts.
const letters = (text: string) => [...text.replace(/[\d.•]/g, "")].sort().join("");

// The sheets of the editor against the PDF of the same document, in a real Chrome: skipped when Chrome is not installed. No server and no network.
describe.skipIf(!existsSync(chromePath()))("the sheets of a document in Chrome", () => {
  let browser: Browser;
  let page: Page;
  let show: (props: LiveScreenProps) => Promise<void>;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 1000 });
    show = await openLiveScreen(page);
  }, 60_000);
  afterAll(() => browser?.close());

  // The tables and paragraphs that are wider than the text.
  const outside = (shown: Page) =>
    shown.evaluate(() => {
      const text = document.querySelector(".oak-paper .ProseMirror")!.getBoundingClientRect();
      return [...document.querySelectorAll(".oak-paper .ProseMirror :is(table,p)")].map((one) => one.getBoundingClientRect().right - text.right).filter((px) => px > 1);
    });

  it.each([
    ["typed", (word: string) => word, {}],
    ["as the value of a field", () => "{{zzWord}}", { field: true }],
  ])("a long address %s in a table breaks where the PDF breaks it", async (_how, write, { field }: { field?: boolean }) => {
    for (const word of ["zz.person.with.long.name@example.test", "https://zz.example.test/" + "abcdefg/".repeat(16), "Zz" + "abcdefghij".repeat(9)]) {
      const text = (one: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text: one }] });
      const row = (...cells: string[]): TiptapNode => ({ type: "tableRow", content: cells.map((one) => ({ type: "tableCell", content: [text(one)] })) });
      const content = [text(WORDS.join(" ").repeat(9)), { type: "table", content: Array.from({ length: 9 }, (_, at) => row("ZZ Person " + at, write(word), write(word), WORDS.join(" ").repeat(3))) }, text(WORDS.join(" ").repeat(9))];
      const live = makeLiveExample({ type: "doc", attrs: { letter: "now" }, content: [{ type: "oakSection", attrs: { id: "s", title: "ZZ", use: "on", rule: null, repeat: null, numbered: false, pageBreakBefore: false }, content }] }, field ? { zzWord: word } : {});
      const margins = { top: 25, right: 20, bottom: 25, left: 20 };
      await show({ live, made: live, source: null, paper: { pageSize: "A4", margins } });
      const sheets = await readSheetPages(page);
      const pages = await readPdfPages(await htmlToPdf({ html: wrapDocumentHtml(renderLiveHtml(live), "gelasio", "now", null), pageSize: "A4", margins }));
      expect(await outside(page)).toEqual([]);
      expect(sheets.map(({ text: one }) => letters(one))).toEqual(pages.map(letters));
      for (const { height } of sheets) expect(Math.abs(height - 1122.5)).toBeLessThanOrEqual(1);
    }
  }, 120_000);

  it("a numbered heading over words for each person, with a table that was cut there, breaks where the PDF breaks it, also once people are moved, and a wrong or missing answer moves no word", async () => {
    const LIST = "repeat.directors";
    const text = (one: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text: one }] });
    const row = (...cells: string[]): TiptapNode => ({ type: "table", attrs: { look: { left: 0, cut: 1 } }, content: [{ type: "tableRow", content: cells.map((one) => ({ type: "tableCell", content: [text(one)] })) }] });
    const part = (id: string, attrs: Record<string, unknown>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { id, title: "ZZ " + id, use: "on", rule: null, repeat: null, numbered: false, pageBreakBefore: false, ...attrs }, content });
    const some = (from: number, count: number) => Array.from({ length: count }, (_, at) => WORDS[(at * 7 + from) % WORDS.length]).join(" ");
    const people = Array.from({ length: 6 }, (_, at) => ({ key: "officer:" + at, values: { "director.name": "ZZ Person " + "abcdef"[at], "item.zz_part": at === 2 ? "" : some(at, 9 + at * 16) } }));
    let live = makeLiveExample(joinNumberedParts({ type: "doc", attrs: { letter: "now" }, content: [
      part("open", {}, text(some(0, 150))),
      part("head", { numbered: true }, text("ZZ LENDERS"), row("ZZ Lender", "ZZ Part")),
      part("body", { repeat: "directors", partOf: "head" }, row("{{director.name}}", "{{item.zz_part}} " + some(4, 45)), row(some(2, 20), "{{item.zz_part}}")),
      part("next", { numbered: true }, text("ZZ NEXT"), text(some(1, 200))),
    ] }), { [LIST]: people });
    live = { ...live, state: { ...live.state, itemFields: { "item.zz_part": { label: "Which part of the loan this person gives", type: "number" } } } };
    const margins = { top: 25, right: 20, bottom: 25, left: 20 };
    for (const order of [null, [5, 2, 0, 4, 1, 3]]) {
      if (order) live = arrangePeople(live, LIST, order.map((at) => "officer:" + at));
      await show({ live, made: live, source: null, paper: { pageSize: "A4", margins } });
      const sheets = await readSheetPages(page);
      const html = wrapDocumentHtml(renderLiveHtml(live), "gelasio", "now", null);
      const pages = await readPdfPages(await htmlToPdf({ html, pageSize: "A4", margins }));
      expect(pages.length).toBeGreaterThan(2);
      expect(html.split("ZZ LENDERS")).toHaveLength(2);
      expect(html.match(/<table/g)).toHaveLength(1);
      expect(sheets.map(({ text: one }) => letters(one))).toEqual(pages.map(letters));
    }
    // Every field in orange that was not, and the other way round: every line stands where it stood.
    const [orange, moved] = await page.evaluate(() => {
      const text = document.querySelector(".oak-paper .ProseMirror")!;
      const lines = () => {
        const range = document.createRange();
        range.selectNodeContents(text);
        return JSON.stringify([...range.getClientRects()].map(({ x, y, width, height }) => [x, y, width, height].map(Math.round)));
      };
      const marked = [...text.querySelectorAll(".oak-field")];
      const before = lines();
      for (const one of marked) one.classList.toggle("oak-field-blank");
      return [marked.length, lines() !== before] as const;
    });
    expect(orange).toBeGreaterThan(12);
    expect(moved).toBe(false);
  }, 60_000);

  it("a page holds as many pixels as Chrome prints on it, to a tenth of one", async () => {
    const paper = await browser.newPage();
    await fc.assert(
      fc.asyncProperty(margins, fc.constantFrom("A4" as const, "LETTER" as const), async (house, pageSize) => {
        const box = sheetBox({ pageSize, margins: house, own: false, textWidthMm: 0 });
        const isOnePage = async (html: string) => {
          await paper.setContent("<!doctype html><style>body{margin:0;font-size:0;line-height:0}div{break-inside:avoid}i{display:inline-block;height:" + box.textHeight * 0.6 + "px}</style>" + html);
          const mm = Object.fromEntries(Object.entries(house).map(([name, value]) => [name, value + "mm"]));
          return (await readPdfPages(await paper.pdf({ format: pageSize === "A4" ? "A4" : "Letter", margin: mm }))).length === 1;
        };
        const high = (px: number) => isOnePage('<div style="height:' + (px - 100) + 'px"></div><div style="height:100px"></div>');
        const wide = (px: number) => isOnePage('<i style="width:' + (px - 100) + 'px"></i><i style="width:100px"></i>');
        expect([await high(box.textHeight - 0.1), await high(box.textHeight + 0.1), await wide(box.textWidth - 0.1), await wide(box.textWidth + 0.1)]).toEqual([true, false, true, false]);
      }),
      { numRuns: 60, endOnFailure: true },
    );
    await paper.close();
  }, 60_000);

  it("every sheet has the words of the page of the PDF with its number, and is as high as the paper", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(section, { minLength: 4, maxLength: 8 }), fc.option(cutTable), fc.option(letter, { nil: undefined }), fc.option(margins, { nil: undefined }), margins, fc.constantFrom("A4" as const, "A4" as const, "LETTER" as const), fc.constantFrom(null, null, LETTERHEAD),
        async (sections, people, font, own, house, pageSize, letterhead) => {
          const written = sections.map(({ content, ...attrs }, at): TiptapNode => ({ type: "oakSection", attrs: { id: "s" + at, title: "ZZ " + at, use: "on", rule: null, repeat: null, ...attrs }, content }));
          if (people) written.splice(2, 0, ...cutTableSections({ id: "t", cut: 1, ...people }));
          const live = makeLiveExample(
            { type: "doc", attrs: { letter: "now", ...(font ? { page: font } : {}), ...(own ? { margins: own } : {}) }, content: written },
            DATA,
          );
          await show({ live, made: live, source: null, paper: { pageSize, margins: house, letterhead } });
          const sheets = await readSheetPages(page);
          const html = wrapDocumentHtml(renderLiveHtml(live), pageLetterOf(live.doc) ?? "gelasio", "now", ownMarginsOf(live.doc));
          const pdf = await htmlToPdf({ html, pageSize, margins: house, header: letterhead?.header, footer: letterhead?.footer });
          const pages = (await readPdfPages(pdf)).map((text) => (letterhead ? text.replace(/ZZUXTESTLetterhead(line)+/, "").replace("ZZfoot", "") : text));
          expect(sheets.map(({ text }) => letters(text))).toEqual(pages.map(letters));
          for (const { height } of sheets) expect(Math.abs(height - (pageSize === "A4" ? 1122.5 : 1056))).toBeLessThanOrEqual(1);
          // With margins of its own a table may reach into the one at the right, in the PDF too, but never off the paper.
          expect((await outside(page)).filter((px) => px > (own ? (own.right * 96) / 25.4 + 1 : 0))).toEqual([]);
        },
      ),
      { numRuns: Number(process.env.SHEET_RUNS ?? 12), endOnFailure: true },
    );
  }, 600_000);
});

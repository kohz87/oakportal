import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { htmlToPdf } from "@/lib/pdf/html-to-pdf";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { pageLetterOf } from "@/lib/templates/letter/page-letter-of";
import { ownMarginsOf } from "@/lib/templates/margins/own-margins-of";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { wrapDocumentHtml } from "@/server/generation/wrap-document-html";
import { makeLiveExample } from "./helpers/make-live-example";
import { openLiveScreen, type LiveScreenProps } from "./helpers/open-live-screen";
import { readMarginInk } from "./helpers/read-margin-ink";
import { readPdfLines } from "./helpers/read-pdf-lines";
import { readPdfPages } from "./helpers/read-pdf-pages";
import { readSheetPages } from "./helpers/read-sheet-pages";

const WORDS = "the company hereby resolves consideration under agreement directors shall authorised notwithstanding any of and to be".split(" ");
const line = (count: number, from: number): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text: Array.from({ length: count }, (_, at) => WORDS[(at * 7 + from + Math.floor(at / 5)) % WORDS.length]).join(" ") }] });
const section = (id: string, attrs: Record<string, unknown>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { id, title: "ZZ " + id, use: "on", rule: null, numbered: false, pageBreakBefore: false, repeat: null, ...attrs }, content });
const table: TiptapNode = { type: "table", content: Array.from({ length: 14 }, (_, at) => ({ type: "tableRow", content: [30, 60, 8].map((count) => ({ type: "tableCell", content: [line(count + (at === 6 ? 240 : 0), at)] })) })) };
const DOC: TiptapNode = { type: "doc", attrs: { letter: "now" }, content: [section("a", {}, ...Array.from({ length: 9 }, (_, at) => line(110, at)), table), section("b", { pageBreakBefore: true, numbered: true }, ...Array.from({ length: 12 }, (_, at) => line(90, at)))] };
const letters = (text: string) => [...text.replace(/[\d.]/g, "")].sort().join("");

// What comes out of the browser's own Print, in a real Chrome: skipped when Chrome is not installed. No server and no network.
describe.skipIf(!existsSync(chromePath()))("the browser's own Print of a screen with an editor", () => {
  let browser: Browser;
  let page: Page;
  let show: (props: LiveScreenProps) => Promise<void>;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    show = await openLiveScreen(page);
  }, 60_000);
  afterAll(() => browser?.close());

  it.each([
    ["A4", 1440],
    ["LETTER", 1440],
    ["A4", 1000],
    ["A4", 390],
  ] as const)("gives the sheets alone, each on a page with its letterhead: %s at %i", async (pageSize, width) => {
    await page.setViewport({ width, height: 900 });
    const live = makeLiveExample(DOC, {});
    const margins = { top: 25, right: 20, bottom: 25, left: 20 };
    const letterhead = { header: "<p>ZZhead</p>", footer: "<p>ZZfoot</p>" };
    await show({ live, made: live, source: null, paper: { pageSize, margins, letterhead } });
    const sheets = await readSheetPages(page);
    expect(sheets.length).toBeGreaterThan(5);
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: false });
    const pages = await readPdfPages(pdf);
    // The screen's own words, such as Save, are nowhere.
    expect(pages.map((text) => [text.split("ZZhead").length, text.split("ZZfoot").length])).toEqual(sheets.map(() => [2, 2]));
    expect(pages.map((text) => letters(text.replace("ZZhead", "").replace("ZZfoot", "")))).toEqual(sheets.map(({ text }) => letters(text)));
    // Line for line what the document's own PDF has, also in a table with columns as wide as their words ask for.
    expect(await readPdfLines(pdf)).toEqual(await readPdfLines(await htmlToPdf({ html: wrapDocumentHtml(renderLiveHtml(live), pageLetterOf(live.doc) ?? "gelasio", "now", ownMarginsOf(live.doc)), pageSize, margins, ...letterhead })));
    // The lines of a table that goes on over the next page stay out of the margins (25 mm is 70 points).
    expect(await readMarginInk(pdf, { margin: 66, skip: { from: 10, to: 45 } })).toEqual(sheets.map(() => 0));
  }, 60_000);
});

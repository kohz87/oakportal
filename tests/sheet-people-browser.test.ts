import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { chromePath } from "@/lib/pdf/chrome-path";
import { embedPageFont } from "@/lib/pdf/embed-page-font";
import { htmlToPdf } from "@/lib/pdf/html-to-pdf";
import { setLongWords } from "@/lib/pdf/set-long-words";
import { printedTextWidth } from "@/lib/templates/sheets/printed-text-width";
import { sheetBox } from "@/lib/templates/sheets/sheet-box";
import type { Party } from "@/lib/templates/party/party-types";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { wrapDocumentHtml } from "@/server/generation/wrap-document-html";
import { cutTableSections, type CutTable } from "./helpers/cut-table-sections";
import { makeLiveExample } from "./helpers/make-live-example";
import { openLiveScreen, type LiveScreenProps } from "./helpers/open-live-screen";
import { readPdfLines } from "./helpers/read-pdf-lines";
import { readPdfPages } from "./helpers/read-pdf-pages";
import { readSheetPages } from "./helpers/read-sheet-pages";

const WORDS = "the company hereby resolves consideration under agreement directors shall authorised notwithstanding any of and to be".split(" ");
const words = (count: number, from = 0) => Array.from({ length: count }, (_, at) => WORDS[(at * 7 + from + Math.floor(at / 5)) % WORDS.length]).join(" ");
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Record<string, unknown>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { id, title: "ZZ " + id, use: "on", rule: null, numbered: false, pageBreakBefore: false, repeat: null, ...attrs }, content });
const people = (count: number) => ({ "repeat.directors": Array.from({ length: count }, (_, at) => ({ key: "officer:" + at, values: { "director.name": "ZZ Person " + words(1 + (at % 4), at) + " " + at, "director.role": words(2 + ((at * 5) % 23), at), "director.email": "zz.person." + (at % 3 === 0 ? "with.a.very.long.name.indeed." : "") + "n" + at + "@subsidiary.example.test" } })) });
const letters = (text: string) => [...text.replace(/[\d.•]/g, "")].sort().join("");
const MARGINS = { top: 25, right: 20, bottom: 25, left: 20 };
const ROW = ["{{director.name}}", "{{director.role}}", "{{director.email}}"];
const TABLE: CutTable = { id: "t", cut: 1, head: ["ZZ Name", "ZZ Role", "ZZ Email"], row: ROW, total: "ZZ Total of all of them " + words(9), widths: [null, null, null] };

// Tables with a row for each person and the people beside the text, on the sheets of the editor against the PDF, in a real Chrome: skipped when Chrome is not installed. No server and no network.
describe.skipIf(!existsSync(chromePath()))("the people of a document on its sheets in Chrome", () => {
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

  const htmlOf = (live: LiveDocument) => wrapDocumentHtml(renderLiveHtml(live), "gelasio", "now", null);
  const pdfOf = (live: LiveDocument) => htmlToPdf({ html: htmlOf(live), pageSize: "A4", margins: MARGINS });
  const open = async (live: LiveDocument) => {
    await show({ live, made: live, source: null, paper: { pageSize: "A4", margins: MARGINS } });
    return readSheetPages(page);
  };
  // Each row of the tables: where its cells start and end, and how high it is; not of one that goes over the end of a page.
  const rowsOf = (at: Page, within: string) =>
    at.$$eval(within + " tr:not(.oak-room)", (all) => {
      const left = all[0]!.closest("table")!.getBoundingClientRect().left;
      return all.map((row) => ({ cells: [...row.children].flatMap((cell) => { const box = cell.getBoundingClientRect(); return [box.left - left, box.right - left]; }), high: row.querySelector(".oak-room") ? null : row.getBoundingClientRect().height }));
    });

  it.each<[string, Partial<CutTable>, number]>([
    ["without widths", {}, 45],
    ["without widths and with no total", { total: null }, 45],
    ["in a numbered section", { numbered: true }, 45],
    ["with a width for every column", { widths: [120, 160, 201] }, 45],
    ["with a width for one column", { widths: [120, null, null] }, 45],
    ["with a long address in every cell", { row: ["{{director.name}}", "{{director.email}}/{{director.email}}", "{{director.email}}"] }, 30],
    ["with nobody in it", {}, 0],
  ])("a table %s is one table in the editor, in the PDF and in the browser's own Print", async (_how, given, count) => {
    const live = makeLiveExample({ type: "doc", attrs: { letter: "now" }, content: [section("a", {}, line(words(230))), ...cutTableSections({ ...TABLE, ...given }), section("z", {}, line(words(160, 3)))] }, people(count));
    const sheets = await open(live);
    const paper = await browser.newPage();
    // Laid out by the steps of the PDF (html-to-pdf.ts), and as wide as Chrome prints it.
    const width = printedTextWidth("A4", MARGINS, "gelasio");
    await paper.setContent(embedPageFont(htmlOf(live)));
    await setLongWords(paper, width);
    await paper.addStyleTag({ content: "main{width:" + sheetBox({ pageSize: "A4", margins: MARGINS, own: false, textWidthMm: width }).textWidth + "px}" });
    await paper.evaluate(() => document.fonts.ready.then(() => undefined));
    const [drawn, printed] = [await rowsOf(page, ".oak-paper"), await rowsOf(paper, "body")];
    await paper.close();
    expect(drawn).toHaveLength(printed.length);
    drawn.forEach(({ cells, high }, at) => {
      expect(cells.map((px, i) => Math.abs(px - printed[at]!.cells[i]!)).filter((off) => off > 1), "row " + at).toEqual([]);
      if (high !== null) expect(Math.abs(high - printed[at]!.high!), "the height of row " + at).toBeLessThanOrEqual(1);
    });
    const pdf = await pdfOf(live);
    expect(sheets.map(({ text }) => letters(text))).toEqual((await readPdfPages(pdf)).map(letters));
    for (const { height } of sheets) expect(Math.abs(height - 1122.5)).toBeLessThanOrEqual(1);
    expect(await readPdfLines(await page.pdf({ preferCSSPageSize: true }))).toEqual(await readPdfLines(pdf));
  }, 90_000);

  // Nine directors, each with a row in the table and a statement of their own to sign.
  const NAMES = Array.from({ length: 9 }, (_, at) => "ZZ Person " + "ABCDEFGHI"[at]);
  const statements = (): LiveScreenProps => {
    const data = { zzPlace: "", "repeat.directors": NAMES.map((name, at) => ({ key: "officer:" + at, values: { "director.name": name, "director.role": words(2 + at * 7, at), "director.email": "zz." + at + "@example.test" } })) };
    const live = makeLiveExample({ type: "doc", attrs: { letter: "now" }, content: [
      section("a", {}, line(words(230))),
      ...cutTableSections({ ...TABLE, total: null }),
      section("m", {}, line("Between " + words(20))),
      section("p", { repeat: "directors" }, line("Statement of {{director.name}}. {{director.role}} " + words(70)), { type: "oakSignature", attrs: { role: "Director", fields: ["signature", "name"] } }),
      section("z", {}, line(words(300, 3) + " {{zzPlace}} " + words(100, 5))),
    ] }, data);
    const parties = NAMES.map((name, at) => ({ key: "officer:" + at, name, roles: ["Director"], sources: ["officers"], corporate: false }) as unknown as Party);
    return { live, made: live, source: null, lists: { "repeat.directors": parties }, paper: { pageSize: "A4", margins: MARGINS } };
  };
  const openStatements = async () => {
    await show(statements());
    await readSheetPages(page);
    await page.evaluate(() => scrollTo(0, 0));
  };
  const row = (name: string) => '.live-people [data-person="officer:' + NAMES.indexOf(name) + '"]';
  const order = () => page.$$eval(".live-people [data-person]", (all) => all.map((one) => one.querySelector<HTMLElement>(".tpill-label")!.innerText));
  const stated = () => page.$eval(".oak-paper .ProseMirror", (el) => [...el.textContent!.matchAll(/Statement of (ZZ Person [A-I])/g)].map(([, name]) => name));
  const topOf = (selector: string) => page.$eval(selector, (el) => el.getBoundingClientRect().top);
  const centre = async (selector: string) => {
    const box = (await (await page.$(selector))!.boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const press = async (selector: string) => {
    const { x, y } = await centre(selector);
    await page.mouse.click(x, y);
  };
  // What stands on each sheet against the pages of the PDF made from what the screen would save.
  const samePages = async () => {
    const sheets = await readSheetPages(page);
    const before = await page.evaluate(() => (window as unknown as { saves: unknown[] }).saves.length);
    await page.locator('::-p-aria([name="Save"][role="button"])').click();
    await page.waitForFunction((count) => (window as unknown as { saves: unknown[] }).saves.length > count, {}, before);
    const live = JSON.parse(await page.evaluate(() => (window as unknown as { saves: { json: string }[] }).saves.at(-1)!.json)) as LiveDocument;
    expect(sheets.map(({ text }) => letters(text))).toEqual((await readPdfPages(await pdfOf(live))).map(letters));
    for (const { height } of sheets) expect(Math.abs(height - 1122.5)).toBeLessThanOrEqual(1);
  };

  it("the sheets follow people who are switched off, switched on and moved; the row pressed stays where it was on the screen, and the cursor in its words", async () => {
    await openStatements();
    await page.evaluate(() => {
      const own = [...document.querySelectorAll(".oak-paper .ProseMirror p")].find((one) => one.textContent!.includes("Statement of ZZ Person F"))!;
      const walk = document.createTreeWalker(own, NodeFilter.SHOW_TEXT);
      let last: Node | null = null;
      while (walk.nextNode()) last = walk.currentNode;
      document.querySelector<HTMLElement>(".oak-paper .ProseMirror")!.focus({ preventScroll: true });
      getSelection()!.collapse(last, 20);
    });
    await page.evaluate(() => new Promise((done) => setTimeout(done, 150)));
    await page.$eval(row("ZZ Person B"), (el) => el.scrollIntoView({ block: "center" }));
    const steps: [() => Promise<void>, string[]][] = [
      [() => press(row("ZZ Person B") + " .tpill-track"), NAMES.filter((name) => name !== "ZZ Person B")],
      [() => press(row("ZZ Person B") + " .tpill-track"), NAMES],
      [async () => { await press(row("ZZ Person A") + " .secs-grip"); await page.keyboard.press("ArrowDown"); }, [NAMES[1]!, NAMES[0]!, ...NAMES.slice(2)]],
    ];
    for (const [act, now] of steps) {
      const before = await topOf(row("ZZ Person C"));
      await act();
      await readSheetPages(page);
      expect(await stated()).toEqual(now);
      expect(Math.abs((await topOf(row("ZZ Person C"))) - before)).toBeLessThanOrEqual(1);
      await samePages();
    }
    await page.$eval(".oak-paper .ProseMirror", (el) => (el as HTMLElement).focus({ preventScroll: true }));
    await page.evaluate(() => new Promise((done) => setTimeout(done, 150)));
    await page.keyboard.type("QQ");
    const text = await page.$eval(".oak-paper .ProseMirror", (el) => el.textContent!);
    expect(text.slice(0, text.indexOf("QQ")).match(/Statement of ZZ Person [A-I]/g)!.at(-1)).toBe("Statement of ZZ Person F");
    await samePages();
  }, 120_000);

  it("a person dragged by the handle beside the pages goes where the line shows, and the pages follow", async () => {
    await openStatements();
    await page.$eval(row("ZZ Person B"), (el) => el.scrollIntoView({ block: "center" }));
    const [from, to] = [await centre(row("ZZ Person A") + " .secs-grip"), await centre(row("ZZ Person D") + " .live-person")];
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    // Over the pages on the way: they take nothing of it.
    const paper = await centre(".oak-sheet");
    await page.mouse.move(paper.x, to.y, { steps: 6 });
    await page.mouse.move(to.x, to.y + 8, { steps: 6 });
    expect(await page.$$eval(".live-people .drop-above", (all) => all.map((one) => one.closest("[data-person]")!.getAttribute("data-person")))).toEqual(["officer:4"]);
    await page.mouse.up();
    const now = [...NAMES.slice(1, 4), NAMES[0]!, ...NAMES.slice(4)];
    expect(await order()).toEqual(now);
    expect(await page.evaluate(() => getSelection()!.toString())).toBe("");
    await readSheetPages(page);
    expect(await stated()).toEqual(now);
    await samePages();
  }, 90_000);

  it("the lines between the pieces are one line thick also where the sheets are drawn smaller", async () => {
    await page.setViewport({ width: 1000, height: 1000 });
    try {
      await openStatements();
      const overlaps = await page.$$eval(".oak-paper table", (all) => all.slice(1).map((one, at) => all[at]!.getBoundingClientRect().bottom - one.getBoundingClientRect().top));
      expect(await page.$eval(".oak-paper", (el) => Number((el as HTMLElement).style.zoom))).toBeLessThan(0.95);
      // A person's row whose sheet ends has room above it instead.
      const met = overlaps.filter((px) => px > 0);
      expect(met.length).toBeGreaterThan(5);
      for (const px of met) expect(Math.abs(px - 1)).toBeLessThan(0.1);
    } finally {
      await page.setViewport({ width: 1440, height: 1000 });
    }
  }, 60_000);

  it("the shade of a section whose row is under the mouse leaves the line of the table above it", async () => {
    await openStatements();
    const at = await page.evaluate(() => {
      const rows = [...document.querySelectorAll(".oak-paper tr:not(.oak-room)")];
      rows.at(-1)!.scrollIntoView({ block: "center" });
      const box = rows.at(-1)!.getBoundingClientRect();
      return { x: box.left, y: box.bottom + scrollY - 3, width: box.width, height: 4 };
    });
    await page.mouse.move(1, 1);
    await page.evaluate(() => new Promise((done) => setTimeout(done, 150)));
    const before = await page.screenshot({ clip: at });
    // Without scrolling: the row under the mouse is what shades.
    await page.evaluate(() => {
      const row = [...document.querySelectorAll(".secs .secs-item")].find((one) => one.textContent!.includes("ZZ m"))!;
      row.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
      row.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
    });
    await page.waitForSelector(".tpl-sec-hot");
    expect(Buffer.from(await page.screenshot({ clip: at })).equals(Buffer.from(before))).toBe(true);
  }, 60_000);

  it("Next blank brings a field on another sheet into sight, with its box beside it, also right after a person is switched off", async () => {
    await openStatements();
    await page.$eval(row("ZZ Person B"), (el) => el.scrollIntoView({ block: "center" }));
    await press(row("ZZ Person B") + " .tpill-track");
    await page.locator('::-p-aria([name="Next blank"][role="button"])').click();
    await page.waitForSelector(".live-pop input");
    await readSheetPages(page);
    const at = await page.evaluate(() => {
      const box = (el: Element) => { const { top, bottom } = el.getBoundingClientRect(); return { top, bottom }; };
      const field = box(document.querySelector(".oak-paper .oak-field-blank")!);
      const sheet = [...document.querySelectorAll(".oak-sheet")].findIndex((one) => box(one).top <= field.top && box(one).bottom >= field.bottom);
      return { field, pop: box(document.querySelector(".live-pop")!), sheet, high: innerHeight };
    });
    expect(at.sheet).toBeGreaterThan(1);
    expect(at.field.top).toBeGreaterThan(60);
    expect(at.field.bottom).toBeLessThan(at.high - 60);
    expect(Math.min(Math.abs(at.pop.top - at.field.bottom), Math.abs(at.field.top - at.pop.bottom))).toBeLessThanOrEqual(12);
    await page.keyboard.type("ZZ Hall");
    await page.keyboard.press("Enter");
    expect(await page.$$(".oak-paper .oak-field-blank")).toHaveLength(0);
    await samePages();
  }, 90_000);
});

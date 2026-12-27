import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { strayLinksProblem } from "@/lib/templates/gone/stray-links-problem";
import { chromePath } from "@/lib/pdf/chrome-path";
import { AGREEMENT_PRINTS_WHEN } from "@/lib/templates/agreement/agreement-prints-when";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { LibrarySection } from "@/server/templates/library/list-library-sections";
import { openTemplateScreen, type TemplateScreenProps } from "./helpers/open-template-screen";

const line = (words: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text: words }] });
const cell = (words: string): TiptapNode => ({ type: "tableCell", content: [line(words)] });
const heading: TiptapNode = { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "ZZ heading" }] };
const listOf = (...items: TiptapNode[]): TiptapNode => ({ type: "bulletList", content: items.map((one) => ({ type: "listItem", content: [one] })) });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content: [{ type: "oakSection", attrs: newSectionAttrs("a", "ZZ Terms", "on"), content }] });
const DOC = doc(line("ZZ before"), listOf(line("ZZ item one"), line("ZZ item two")), heading, { type: "table", content: [{ type: "tableRow", content: [cell("ZZ cell"), cell("ZZ other")] }] }, line("ZZ after {{zz_fee}} words"));
const library = (count: number) => Array.from({ length: count }, (_, at) => ({ id: "s" + at, name: at === 0 ? "sign-off" : "zz_" + at, label: at === 0 ? "ZZ Sign-off" : "ZZ Section " + at, heading: null, about: "", kind: "resolution", version: 1, settings: { use: "on", pageBreakBefore: false, repeat: null, numbered: false, numberStop: true } })) as unknown as LibrarySection[];
const SIZES = [[1440, 900], [1920, 1080], [720, 450]] as const;

// Sections of the library in the text of a template, and the menus they come from, in a real Chrome: skipped when Chrome is not installed. No server and no network.
describe.skipIf(!existsSync(chromePath()))("a section of the library in the text, in Chrome", () => {
  let browser: Browser;
  let page: Page;
  let show: (props: TemplateScreenProps) => Promise<void>;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    ({ open: show } = await openTemplateScreen(page));
  }, 60_000);
  afterAll(() => browser?.close());

  const settle = (ms = 60) => page.evaluate((wait) => new Promise((done) => requestAnimationFrame(() => setTimeout(done, wait))), ms);
  const shot = (name: string) => (process.env.ZZ_SHOT ? page.screenshot({ path: process.env.ZZ_SHOT + "/" + name + ".png" }) : undefined);
  const press = async (selector: string) => {
    await (await page.waitForSelector(selector, { timeout: 5000 }))!.click();
    await settle();
  };
  const button = (words: string) => press(`::-p-xpath(//button[normalize-space(.)="${words}"])`);
  const inText = (words: string) => press(`::-p-xpath(//div[contains(@class,"ProseMirror")]//*[self::p or self::h2][contains(.,"${words}")])`);
  const library_ = async () => {
    if ((await page.$$('::-p-xpath(//button[normalize-space(.)="From the library"])')).length === 0) await button("More");
    await button("From the library");
  };
  const toasts = () => page.$$eval(".toast", (all) => all.map((one) => one.textContent).join(" "));
  const blocks = () => page.$$eval(".tpl-paper .tpl-sec > *", (all) => all.map((one) => (one.matches(".tpl-linked") ? "LINK" : one.tagName === "DIV" ? "TABLE" : one.tagName)).filter((name) => ["LINK", "P", "UL", "H2", "TABLE"].includes(name)));
  const foot = () => page.$eval(".tpl-save-row", (one) => (one as HTMLElement).innerText.replace(/\s+/g, " "));

  // Regression: it went into the item, the heading or the cell, which then said "[missing section: sign-off]" of a section that exists.
  it.each([["list", "ZZ item one"], ["heading", "ZZ heading"], ["table", "ZZ cell"]])("goes after the %s the cursor is in, and says so", async (name, words) => {
    await show({ contentJson: DOC, sections: library(1) });
    await inText(words);
    await library_();
    await button("ZZ Sign-off");
    await settle(200);
    expect(await toasts()).toBe("Put after the " + name + ": a section stands on a line of its own.");
    expect(await page.$eval(".tpl-paper", (one) => (one as HTMLElement).innerText)).not.toMatch(/missing section|can't print/);
    const order = await blocks();
    expect(order.filter((one) => one === "LINK").length, order.join(" ")).toBe(1);
    expect(order[order.indexOf("LINK") - 1]).toBe({ list: "UL", heading: "H2", table: "TABLE" }[name]);
    await shot("put-" + name);
  });

  // Regression: Publish opened "Details", where nothing is wrong, over the reason, and the red words stayed after the place was put right.
  it("one that stands in a list keeps Publish back with the reason beside it, which leads there and goes once it is put right", async () => {
    const wrong = doc(...Array.from({ length: 50 }, (_, at) => line("ZZ line " + at)), listOf(line("ZZ item"), line("{{> sign-off}}")));
    await show({ contentJson: wrong, sections: library(1) });
    await inText("ZZ line 3");
    await page.keyboard.type("x");
    const words = strayLinksProblem(wrong)!;
    await page.evaluate((json) => void Object.assign(window, JSON.parse(json)), JSON.stringify({ refuse: { ok: false, error: words, fieldErrors: { contentJson: [words] } } }));
    await button("Publish");
    await settle(100);
    expect(await page.$$eval(".modal", (all) => all.filter((one) => one.checkVisibility()).length)).toBe(0);
    expect(await foot()).toContain(words);
    for (const [width, height] of SIZES) {
      await page.setViewport({ width, height });
      await settle(150);
      await shot("publish-" + width);
      const [wide, inner] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
      expect(wide).toBeLessThanOrEqual(inner!);
    }
    await page.setViewport({ width: 1440, height: 900 });
    await button("Show the place");
    await settle(200);
    expect(await page.$eval(".tpl-token-stray", (one) => one.checkVisibility() && one.getBoundingClientRect().bottom < window.innerHeight - 60 && one.getBoundingClientRect().top > 60)).toBe(true);
    await shot("place");
    await page.keyboard.press("Backspace");
    await settle();
    expect(await foot()).not.toContain("can't print");
    expect(await foot()).toContain("Not published yet");
    await page.evaluate(() => void Object.assign(window, { refuse: undefined }));
  });

  // Regression: one letter in another line took away what only the server knows, though nothing was put right.
  it("a reason that lies in the library stays beside Publish while somebody types, until the next Publish", async () => {
    await show({ contentJson: DOC });
    await inText("ZZ after");
    await page.keyboard.type("x");
    await page.evaluate(() => void Object.assign(window, { refuse: { ok: false, error: "ZZ the library", fieldErrors: {} } }));
    await button("Publish");
    await settle(100);
    await page.keyboard.type("y");
    await inText("ZZ before");
    await page.keyboard.type("z");
    await settle();
    expect(await foot()).toContain("ZZ the library");
    await page.evaluate(() => void Object.assign(window, { refuse: undefined }));
    await button("Publish");
    await settle(100);
    expect(await foot()).toContain("Version 4 is published");
  });

  // Regression: the menu was longer than the window and lay under the bar; the dialog went past the lower edge.
  it.each(SIZES)("the menu and the dialog of the library are wholly in the window, with one scroll and a search, at %i x %i", async (width, height) => {
    await page.setViewport({ width, height });
    await show({ contentJson: DOC, sections: library(60) });
    await inText("ZZ after");
    await library_();
    const boxOf = (selector: string) =>
      page.$eval(selector, (one) => {
        const { top, bottom, left, right } = one.getBoundingClientRect();
        const over = [[left + 20, top + 6], [left + 20, bottom - 6]].every(([x, y]) => one.contains(document.elementFromPoint(x!, y!)));
        const scrolls = [one, ...one.querySelectorAll("*")].filter((el) => /auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1).length;
        return { isIn: top >= 0 && bottom <= window.innerHeight && left >= 0 && right <= window.innerWidth, over, scrolls };
      });
    await shot("menu-" + width);
    expect(await boxOf(".tpl-pop-list")).toEqual({ isIn: true, over: true, scrolls: 1 });
    await page.type('.tpl-pop-list input[type="search"]', "sign");
    await settle();
    expect(await page.$$eval(".tpl-pop-list [role=menuitem]", (all) => all.map((one) => one.textContent))).toEqual(["ZZ Sign-off"]);
    await shot("menu-search-" + width);
    await page.keyboard.press("Escape");
    await button("Add section");
    await shot("add-" + width);
    expect(await boxOf(".modal")).toEqual({ isIn: true, over: true, scrolls: 1 });
    await page.$eval(".modal", (one) => one.scrollTo(0, 900));
    await settle();
    // The search and the buttons stay in sight while the list moves under them.
    expect(await page.evaluate(() => [".secs-find input", ".secs-foot button"].map((one) => { const el = document.querySelector(one)!; const { left, top, width: w, height: h } = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(left + w / 2, top + h / 2)); }))).toEqual([true, true]);
    await shot("add-down-" + width);
    await page.setViewport({ width: 1440, height: 900 });
  });

  it("a short library has no search in its menu", async () => {
    for (const [count, searches] of [[7, 0], [8, 1]] as const) {
      await show({ contentJson: DOC, sections: library(count) });
      await inText("ZZ after");
      await library_();
      expect((await page.$$(".tpl-pop-list input")).length).toBe(searches);
      await page.keyboard.press("Escape");
    }
  });

  // Regression: "effective" found nothing.
  it.each([["effective", "Agreement effective date"], ["agreement date", "Agreement date"], ["term", "Agreement term"]])("Insert field finds “%s” of an agreement", async (words, label) => {
    await show({ contentJson: DOC });
    await inText("ZZ before");
    await button("Insert field");
    await page.type(".tpl-field-search input", words);
    await settle();
    expect(await page.$$eval(".tpl-field-row", (all) => all.map((one) => one.textContent))).toContain(label);
    if (words !== "effective") return;
    await shot("effective");
    await button(label);
    await press(".tpl-pop-list button");
    // Its code shows while the cursor is behind it.
    await inText("ZZ heading");
    expect(await page.$eval('.tpl-paper [data-key="agreement.effectiveDate"].oak-field', (one) => one.getAttribute("data-label"))).toContain("Agreement effective date");
  });

  // Regression: "Only for a letter made with New agreement", though Generate documents asks for the agreement too.
  it("the note at a fee table says when it prints", async () => {
    await show({ contentJson: doc(line("ZZ before"), { type: "oakAgreement", attrs: { prints: { part: "fees", rows: null } } }) });
    await press(".tpl-paper [data-oak-agreement], .tpl-paper .ProseMirror .tpl-sec > div:last-child, .tpl-paper .oak-agreement");
    await settle(150);
    expect(await page.$eval("#app", (one) => one.textContent)).toContain(AGREEMENT_PRINTS_WHEN);
    await shot("fees");
  });
});

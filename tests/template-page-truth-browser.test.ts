import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { AGREEMENT_PRINTS_WHEN } from "@/lib/templates/agreement/agreement-prints-when";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { LibrarySection } from "@/server/templates/library/list-library-sections";
import { openTemplateScreen, type TemplateScreenProps } from "./helpers/open-template-screen";

const line = (words: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text: words }] });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });
const section = (id: string, title: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, title, "on"), ...attrs }, content });
const lib = (name: string, label: string, first: string) => ({ id: name, name, label, heading: null, about: "", first, kind: "ordinary", version: 1, settings: { use: "on", numbered: false, numberStop: false, pageBreakBefore: false, repeat: null, posts: null } }) as unknown as LibrarySection;
const LIBRARY = [lib("zz_foot", "ZZ Footer", "ZZ library words."), lib("zz_a", "ZZ Fees", "The fee is due each month."), lib("zz_b", "ZZ Fees", "The fee is due each year.")];
// As every section that is made in the library is linked: the link is all it holds.
const DOC = doc(section("open", "Opening", { use: "required" }, line("ZZ opening")), section("foot", "Footer", {}, line("{{> zz_foot}}")), section("mine", "Mine", {}, line("ZZ my words")), section("last", "Last", {}, line("ZZ last words")));
const WORDS = { zz_foot: doc(line("ZZ library words.")) };
type Screen = { sent: { contentJson: string; sure?: boolean }[]; fresh?: unknown; refuse?: unknown; shareWait?: number; shares?: number };

// The page of a template in a real Chrome: what it says it did is what it did. Skipped when Chrome is not installed. No server and no network.
describe.skipIf(!existsSync(chromePath()))("the template page says and undoes what it does, in Chrome", () => {
  let browser: Browser;
  let page: Page;
  let show: (props: TemplateScreenProps) => Promise<void>;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    ({ open: show } = await openTemplateScreen(page));
  }, 60_000);
  afterAll(() => browser?.close());
  beforeEach(async () => {
    await page.setViewport({ width: 1440, height: 1000 });
    await page.evaluate(() => Object.assign(window, { fresh: undefined, refuse: undefined, shareWait: 0, shares: 0, shareRefuses: undefined, sent: [] }));
  });

  const open = (props: Partial<TemplateScreenProps> = {}) => show({ contentJson: DOC, sections: LIBRARY, words: WORDS, ...props });
  const settle = (ms = 60) => page.evaluate((wait) => new Promise((done) => requestAnimationFrame(() => setTimeout(done, wait))), ms);
  const press = async (selector: string) => {
    await (await page.waitForSelector(selector, { timeout: 5000 }))!.click();
    await settle();
  };
  const button = (words: string, inside = "*") => press(`::-p-xpath(//${inside}//button[normalize-space(.)="${words}"])`);
  const menu = async (name: string, words: string) => {
    await press(`::-p-xpath(//div[contains(@class,"secs-item")][.//b[normalize-space(.)="${name}"]]//*[contains(@class,"colsel")]/button)`);
    await button(words, '*[contains(@class,"colsel")]');
  };
  const names = () => page.$$eval(".secs-pick b", (all) => all.map((one) => one.textContent));
  const paper = () => page.$$eval(".tpl-paper .ProseMirror p", (all) => all.filter((one) => one.checkVisibility()).map((one) => one.innerText.trim()).filter(Boolean));
  const toasts = () => page.$$eval(".toast", (all) => all.map((one) => one.textContent).join(" "));
  const set = (values: Partial<Screen>) => page.evaluate((json) => void Object.assign(window, JSON.parse(json)), JSON.stringify(values));
  const sent = () => page.evaluate(() => (window as unknown as Screen).sent);
  const undoAll = async () => {
    for (let i = 0; i < 20 && !(await page.$eval(".tpl-toolbar [aria-label^=Undo]", (one) => (one as HTMLButtonElement).disabled)); i++) await press(".tpl-toolbar [aria-label^=Undo]");
  };

  it("makes an own copy of a section that is only a link, with the words, and Undo gives the link back", async () => {
    await open();
    await menu("Footer", "Make its own copy");
    expect(await page.$(".tpl-linked")).toBeNull();
    expect(await paper()).toContain("ZZ library words.");
    expect(await toasts()).toContain("This template has its own copy now.");
    await button("Undo", 'div[contains(@class,"toast")]');
    expect(await page.$(".tpl-linked")).not.toBeNull();
  });

  it("everything done from the list is undone step by step, back to the start, a save to the library too", async () => {
    await open();
    const before = [await names(), await paper()];
    await menu("Footer", "Make its own copy");
    await menu("Mine", "Save to library");
    expect(await toasts()).toMatch(/Mine is in the library\..*stays in the library.*Undo/);
    await press('[aria-label="Last, on at the start"]');
    await menu("Last", "Move up");
    await menu("Opening", "Remove");
    await undoAll();
    expect([await names(), await paper()]).toEqual(before);
  });

  it("the Undo of a message takes back that change only, and says so once something else came after it", async () => {
    await open();
    await menu("Last", "Remove");
    await press('[aria-label="Mine, on at the start"]');
    await button("Undo", 'div[contains(@class,"toast")]');
    expect(await names()).toEqual(["Opening", "Footer", "Mine"]);
    expect(await toasts()).toContain("Something else was changed since.");
  });

  it("words typed while a section goes to the library stay, and a second press makes no second one", async () => {
    await open();
    await set({ shareWait: 400 });
    await press('::-p-xpath(//button[contains(@class,"secs-pick")][.//b[.="Mine"]])');
    await page.evaluate(() => {
      const link = [...document.querySelectorAll<HTMLButtonElement>(".secs-under button")].find((one) => one.textContent === "Save to library")!;
      link.click();
      link.click();
    });
    await press("::-p-xpath(//p[contains(.,'ZZ my words')])");
    await page.keyboard.press("End");
    await page.keyboard.type(" and more");
    await settle(600);
    expect(await paper()).toContain("ZZ my words and more");
    expect(await page.evaluate(() => (window as unknown as Screen).shares)).toBe(1);
    expect(await toasts()).toContain("You changed it since, so this template keeps its own words.");
  });

  it("takes in the library's words of now when somebody comes back to the page", async () => {
    await open();
    await set({ fresh: { zz_foot: doc(line("ZZ newer words.")) } });
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await settle();
    expect(await paper()).toContain("ZZ newer words.");
    expect(await paper()).not.toContain("ZZ library words.");
  });

  it("shows what changed in the library before it publishes, once, and only then", async () => {
    await open();
    await menu("Last", "Remove");
    await set({ fresh: WORDS });
    await button("Publish");
    expect(await sent()).toHaveLength(1);
    await menu("Mine", "Remove");
    await set({ fresh: { zz_foot: doc(line("ZZ newer words.")) } });
    await button("Publish");
    expect(await sent()).toHaveLength(1);
    const dialog = await page.$eval(".modal", (one) => one.textContent);
    expect(dialog).toContain("The library changed");
    expect(dialog).toMatch(/ZZ Footer.*ZZ newer words\./);
    await button("Publish", 'div[contains(@class,"modal")]');
    expect(await sent()).toHaveLength(2);
    await menu("Opening", "Settings");
    await button("Cancel", 'div[contains(@class,"modal")]');
    await press('[aria-label="Footer, on at the start"]');
    await button("Publish");
    expect(await sent()).toHaveLength(3);
  });

  it("names the automations that would stop and publishes only when told to", async () => {
    await open({ turned: true, notes: ["Its 2 resolutions are sections now."] });
    expect(await page.$eval(".tpl-turned", (one) => one.textContent)).toContain("Its 2 resolutions are sections now.");
    await set({ refuse: { ok: false, losing: ["ZZ Yearly", "ZZ Monthly"] } });
    await button("Publish");
    expect(await page.$eval(".modal", (one) => one.textContent)).toMatch(/ZZ Yearly and ZZ Monthly are on and give/);
    await set({ refuse: undefined });
    await page.evaluate(() => void ((window as unknown as Screen).refuse = undefined));
    await button("Publish anyway", 'div[contains(@class,"modal")]');
    expect((await sent()).map((one) => one.sure ?? false)).toEqual([false, true]);
    expect(await page.$(".tpl-turned")).toBeNull();
    await open();
    expect(await page.$(".tpl-turned")).toBeNull();
  });

  it("tells sections of one name apart by their first words", async () => {
    await open();
    await press(".secs-add");
    const rows = await page.$$eval(".secs-picks li", (all) => all.map((one) => one.textContent));
    expect(rows).toEqual([expect.stringContaining("ZZ library words."), expect.stringContaining("The fee is due each month."), expect.stringContaining("The fee is due each year.")]);
    await page.setViewport({ width: 390, height: 844 });
    await settle();
    expect(await page.$$eval(".secs-picks .secs-first", (all) => all.map((one) => one.checkVisibility()))).toEqual([false, true, true]);
  });

  it("makes a signature block for each director in one go", async () => {
    await open();
    await press(".secs-add");
    await button("Write your own");
    await page.select(".modal select[name=kind]", "SIGNATURES");
    expect(await page.$$eval(".modal select[name=signs] option", (all) => all.map((one) => one.textContent))).toEqual(["Director", "Shareholder", "Officer", "Signer of the agreement", "Authorised representative of the agreement", "Nobody (one block)"]);
    await button("Add section", 'div[contains(@class,"modal")]');
    expect((await names()).at(-1)).toBe("Signatures");
    expect(await page.$eval(".secs-item.on", (one) => one.textContent)).toContain("for each director");
    expect(await page.$eval(".tpl-paper .tpl-sign", (one) => one.textContent)).toContain("Director");
    await button("Publish");
    const made = (JSON.parse((await sent()).at(-1)!.contentJson) as TiptapNode).content!.at(-1)!;
    expect([made.attrs!.repeat, made.attrs!.use, made.content!.map((one) => one.type)]).toEqual(["directors", "required", ["oakSignature"]]);
  });

  // Regression: for whom a section prints could only be set after it was there, under Settings and then More.
  it("writes a numbered resolution for each director in one go, one row of the list whose heading prints once, and its settings show it at once", async () => {
    await open();
    await press(".secs-add");
    await button("Write your own");
    await page.type(".modal input", "ZZ Appointment");
    await page.type(".modal textarea", "that they be appointed.");
    await page.select(".modal select[name=repeat]", "directors");
    expect(await page.$eval(".modal", (one) => one.textContent)).toContain("Its heading prints once, its words for each.");
    await button("Add section", 'div[contains(@class,"modal")]');
    expect((await names()).at(-1)).toBe("1. ZZ Appointment");
    expect(await page.$eval(".secs-item.on", (one) => one.textContent)).toContain("for each director");
    await button("Publish");
    const made = (JSON.parse((await sent()).at(-1)!.contentJson) as TiptapNode).content!.slice(-2);
    expect(made.map(({ attrs }) => [attrs!.numbered, attrs!.repeat, attrs!.partOf ?? null])).toEqual([[true, null, null], [false, "directors", made[0]!.attrs!.id]]);
    await menu("1. ZZ Appointment", "Settings");
    expect(await page.$$eval(".modal label", (all) => all.filter((one) => one.checkVisibility()).map((one) => one.querySelector("select")?.selectedOptions[0]?.textContent ?? null).filter(Boolean))).toContain("For each director");
  });

  it("makes a signature block for each signer of the agreement, and says when that prints", async () => {
    await open();
    await press(".secs-add");
    await button("Write your own");
    await page.select(".modal select[name=kind]", "SIGNATURES");
    await page.select(".modal select[name=signs]", "signers");
    expect(await page.$eval(".modal", (one) => one.textContent)).toContain(AGREEMENT_PRINTS_WHEN);
    await button("Add section", 'div[contains(@class,"modal")]');
    expect(await page.$eval(".secs-item.on", (one) => one.textContent)).toContain("for each signer of the agreement");
  });

  it("says that a section follows the library to somebody who can't read it, and that it is gone only when it is", async () => {
    await open({ sections: [] });
    await press('::-p-xpath(//button[contains(@class,"secs-pick")][.//b[.="Footer"]])');
    expect(await page.$eval(".secs-under", (one) => one.textContent)).toContain("Its words follow the library.");
    await open({ words: {} });
    await press('::-p-xpath(//button[contains(@class,"secs-pick")][.//b[.="Footer"]])');
    expect(await page.$eval(".secs-under", (one) => one.textContent)).toContain("no longer in the library");
  });

  it("keeps the row that is moved by the arrow keys in sight, and the keyboard in the list after Remove", async () => {
    const many = doc(...Array.from({ length: 40 }, (_, i) => section("s" + i, "Row " + i, {}, line("ZZ words " + i))));
    await open({ contentJson: many });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.focus('[data-grip="s0"]');
    for (let i = 0; i < 24; i++) await page.keyboard.press("ArrowDown");
    await settle(400);
    const at = await page.$eval('[data-grip="s0"]', (one) => ({ top: one.getBoundingClientRect().top, bottom: one.getBoundingClientRect().bottom, bar: document.querySelector(".tpl-save-row")!.getBoundingClientRect().top }));
    expect(at.top).toBeGreaterThan(0);
    expect(at.bottom).toBeLessThan(at.bar);
    await open();
    await page.focus('[aria-label="More for Mine"]');
    await page.keyboard.press("Enter");
    await settle();
    await page.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>(".colsel button")].find((one) => one.textContent === "Remove")!.focus());
    await page.keyboard.press("Enter");
    await settle();
    expect(await page.evaluate(() => document.activeElement!.textContent)).toContain("Last");
  });

  it("on a phone a chosen section stands clear of the bars at the foot", async () => {
    const many = doc(...Array.from({ length: 14 }, (_, i) => section("s" + i, "Row " + i, {}, line("ZZ words " + i), line("ZZ more " + i))));
    await page.setViewport({ width: 390, height: 844 });
    await open({ contentJson: many });
    await page.evaluate(() => window.scrollTo(0, 0));
    for (const name of ["Row 13", "Row 6"]) {
      await page.evaluate((wanted) => [...document.querySelectorAll<HTMLButtonElement>(".secs-pick")].find((one) => one.textContent!.startsWith(wanted))!.click(), name);
      await settle(1500);
      const seen = await page.evaluate(() => ({ bottom: document.querySelector(".tpl-sec-on")!.getBoundingClientRect().bottom, top: document.querySelector(".tpl-sec-on")!.getBoundingClientRect().top, bar: document.querySelector(".tpl-save-row")!.getBoundingClientRect().top, y: scrollY, most: document.documentElement.scrollHeight - innerHeight, margin: getComputedStyle(document.querySelector(".tpl-sec-on")!).scrollMarginBottom }));
      expect(seen.bottom, name + JSON.stringify(seen)).toBeLessThan(seen.bar);
      expect(seen.top, name).toBeGreaterThan(40);
    }
  });
});

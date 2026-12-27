import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { LibrarySection } from "@/server/templates/library/list-library-sections";
import { openTemplateScreen, type TemplateScreenProps } from "./helpers/open-template-screen";

const line = (words: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text: words }] });
const section = (id: string, title: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, title, "on"), ...attrs }, content });
const numbered = { numbered: true, numberStop: true };
const LIBRARY = [["zz_bank", "ZZ Bank"], ["zz_acra", "ZZ Filings"], ["zz_seal", "ZZ Seal"]].map(([name, label]) => ({ id: name, name, label, heading: name === "zz_acra" ? "SECOND" : label!.toUpperCase(), about: "", kind: "resolution", version: 1, settings: { use: "on", pageBreakBefore: false, repeat: null, ...numbered } })) as unknown as LibrarySection[];
const DOC: TiptapNode = {
  type: "doc",
  content: [
    section("open", "Opening", { use: "required" }, line("ZZ UX TEST opening of {{company.name}}")),
    section("one", "First", numbered, line("FIRST"), line("ZZ words of the first.")),
    section("two", "Second", numbered, line("SECOND"), line("{{> zz_acra}}")),
    section("three", "Third", numbered, line("THIRD"), line("ZZ words of the third.")),
  ],
};
const WORDS = { zz_acra: { type: "doc", content: [line("ZZ library words for {{custom.bank}}.")] } };

// The page of a template in a real Chrome, with its list of sections: skipped when Chrome is not installed. No server and no network.
describe.skipIf(!existsSync(chromePath()))("the sections of a template in Chrome", () => {
  let browser: Browser;
  let page: Page;
  let show: (props: TemplateScreenProps) => Promise<void>;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 1000 });
    ({ open: show } = await openTemplateScreen(page));
  }, 60_000);
  afterAll(() => browser?.close());

  const open = (props: Partial<TemplateScreenProps> = {}) => show({ contentJson: DOC, sections: LIBRARY, words: WORDS, ...props });
  const settle = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 60))));
  const press = async (selector: string) => {
    await (await page.waitForSelector(selector))!.click();
    await settle();
  };
  const button = (words: string, inside = "") => press(`::-p-xpath(//${inside || "*"}//button[normalize-space(.)="${words}"])`);
  const MENU = '*[contains(@class,"colsel")]';
  const row = (name: string) => `::-p-xpath(//div[contains(@class,"secs-item")][.//b[contains(.,"${name}")]])`;
  const names = () => page.$$eval(".secs-pick b", (all) => all.map((one) => one.textContent));
  // What is on the paper, with its numbers, as somebody reads it.
  const paper = () =>
    page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".tpl-paper .ProseMirror p")].filter((one) => one.checkVisibility() && one.getBoundingClientRect().height > 2).map((one) => (one.dataset.number ? one.dataset.number + " " : "") + one.innerText.replace(/\u2060/g, "").trim()).filter(Boolean));
  const said = () => page.$$eval(".sr-only[role=status]", (all) => all.map((one) => (one.textContent ?? "").replace(/\u00a0/g, "")).filter(Boolean).join(" "));
  const toasts = () => page.$$eval(".toast", (all) => all.map((one) => one.textContent).join(" "));

  it("one that is off leaves the paper and the numbers close up; its name stays, and shows it for as long as it is chosen", async () => {
    await open();
    expect(await names()).toEqual(["Opening", "1. First", "2. Second", "3. Third"]);
    expect(await paper()).toContain("2. SECOND");
    await press('[aria-label="First, on at the start"]');
    expect(await names()).toEqual(["Opening", "First", "1. Second", "2. Third"]);
    expect((await paper()).join("|")).not.toMatch(/FIRST|words of the first/);
    expect(await paper()).toContain("1. SECOND");
    expect(await said()).toContain("First is off.");
    await (await page.$(row("First")))!.$(".secs-pick").then((one) => one!.click());
    await settle();
    expect((await paper()).join("|")).toContain("ZZ words of the first.");
    expect(await page.$eval(".tpl-sec-on", (one) => getComputedStyle(one, "::before").content)).toContain("Off. Shown only while it is chosen.");
    await (await page.$(row("Third")))!.$(".secs-pick").then((one) => one!.click());
    await settle();
    expect((await paper()).join("|")).not.toContain("words of the first");
    // The one that is always on has a lock and no switch.
    expect(await page.$$eval(".secs-item", (all) => all.map((one) => [one.querySelector("input, [role=switch]") !== null, one.textContent!.includes("Always on")]))).toEqual([[false, true], [true, false], [true, false], [true, false]]);
  });

  it("the list and the paper mark each other, and a click in the paper chooses in the list, also on words that follow the library", async () => {
    await open();
    await (await page.$(row("Third")))!.hover();
    await settle();
    expect(await page.$eval(".tpl-sec-hot", (one) => one.textContent)).toContain("THIRD");
    await press(".tpl-paper .tpl-linked");
    expect(await page.$eval(".secs-item.on", (one) => one.textContent)).toMatch(/Second.*Its words follow the library\./);
    await page.keyboard.type("x");
    await settle();
    expect(await page.$eval(".tpl-paper .tpl-linked", (one) => one.textContent)).toContain("ZZ library words for ");
    await press("::-p-xpath(//p[contains(.,'words of the third')])");
    expect(await page.$eval(".secs-item.on", (one) => one.textContent)).toMatch(/Third.*Only in this template\./);
  });

  it("moves by dragging, by the arrow keys on the handle, which keeps the keyboard, and by the menu; Undo and Redo take each back", async () => {
    await open();
    const from = (await (await page.$('[data-grip="three"]'))!.boundingBox())!;
    const to = (await (await page.$(row("First")))!.boundingBox())!;
    await page.mouse.move(from.x + 8, from.y + 12);
    await page.mouse.down();
    await page.mouse.move(from.x + 8, to.y + 30, { steps: 6 });
    await page.mouse.move(from.x + 8, to.y + 6, { steps: 2 });
    await settle();
    expect(await page.$eval(".secs-item.drop-above", (one) => one.textContent)).toContain("First");
    await page.mouse.up();
    await settle();
    expect(await names()).toEqual(["Opening", "1. Third", "2. First", "3. Second"]);
    expect(await said()).toContain("Third is now 2 of 4.");
    await page.focus('[data-grip="three"]');
    await page.keyboard.press("ArrowDown");
    await settle();
    expect(await names()).toEqual(["Opening", "1. First", "2. Third", "3. Second"]);
    expect(await page.evaluate(() => (document.activeElement as HTMLElement).dataset.grip)).toBe("three");
    await (await page.$(row("Second")))!.$(".colsel button").then((one) => one!.click());
    await button("Move up", MENU);
    expect(await names()).toEqual(["Opening", "1. First", "2. Second", "3. Third"]);
    await press(".tpl-toolbar [aria-label^=Undo]");
    expect(await said()).toContain("Undone.");
    await press(".tpl-toolbar [aria-label^=Undo]");
    await press(".tpl-toolbar [aria-label^=Undo]");
    expect(await names()).toEqual(["Opening", "1. First", "2. Second", "3. Third"]);
    expect((await page.evaluate(() => document.querySelector<HTMLButtonElement>(".tpl-toolbar [aria-label^=Undo]")!.disabled))).toBe(true);
    await press(".tpl-toolbar [aria-label^=Redo]");
    expect(await names()).toEqual(["Opening", "1. Third", "2. First", "3. Second"]);
    expect(await said()).toContain("Done again.");
  });

  // At the side, or under the paper on a narrow screen, beside sheets of paper.
  it.each([1920, 1440, 1000])("a section is dragged by its handle beside a text of several pages, %i wide", async (width) => {
    await page.setViewport({ width, height: 900 });
    await open({ contentJson: { ...DOC, content: DOC.content!.map((one) => ({ ...one, content: [...one.content!, ...Array.from({ length: 18 }, (_, at) => line("ZZ line " + at))] })) } });
    await page.waitForFunction(() => Number(document.querySelector<HTMLElement>(".oak-paper")!.dataset.pages) > 1);
    const grip = (await page.$('[data-grip="three"]'))!;
    await grip.evaluate((one) => one.scrollIntoView({ block: "center" }));
    await settle();
    const from = (await grip.boundingBox())!;
    const to = (await (await page.$(row("First")))!.boundingBox())!;
    await page.mouse.move(from.x + 8, from.y + 12);
    await page.mouse.down();
    await page.mouse.move(from.x + 8, to.y + 30, { steps: 6 });
    await page.mouse.move(from.x + 8, to.y + 6, { steps: 2 });
    await settle();
    await page.mouse.up();
    await settle();
    expect(await names()).toEqual(["Opening", "1. Third", "2. First", "3. Second"]);
    expect((await paper()).filter((one) => /^\d\. [A-Z]+$/.test(one))).toEqual(["1. THIRD", "2. FIRST", "3. SECOND"]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.setViewport({ width: 1440, height: 1000 });
  });

  it("adds several of the library at a '+' in the order they were ticked, and one of its own, whose words are then typed in the paper", async () => {
    await open();
    await press('[aria-label="Add section after Opening"]');
    for (const name of ["ZZ Seal", "ZZ Bank"]) await press(`::-p-xpath(//label[contains(.,"${name}")]//input)`);
    await button("Add 2");
    expect(await names()).toEqual(["Opening", "1. ZZ Seal", "2. ZZ Bank", "3. First", "4. Second", "5. Third"]);
    expect(await paper()).toContain("ZZ wording of zz_seal.");
    expect(await toasts()).toContain("2 sections added.");
    await press(".secs-add");
    await button("Write your own");
    await page.type(".modal input", "ZZ Mine");
    await page.type(".modal textarea", "that this is mine.");
    await button("Add section", 'div[contains(@class,"modal")]');
    expect((await names()).at(-1)).toBe("6. ZZ Mine");
    expect(await page.$eval(".secs-item.on", (one) => one.textContent)).toContain("ZZ Mine");
    await press("::-p-xpath(//p[contains(.,'this is mine')])");
    await page.keyboard.press("End");
    await page.keyboard.type(" And more.");
    await settle();
    expect((await paper()).join("|")).toContain("this is mine. And more.");
  });

  it("offers only what can go in as it is, says of the others why not and what to do, and puts the heading of a numbered one in with its words", async () => {
    const more = (name: string, label: string, stop: LibrarySection["stop"]) => ({ ...LIBRARY[0]!, id: name, name, label, kind: "ordinary" as const, heading: null, stop });
    await open({ sections: [...LIBRARY, more("zz_word", "ZZ In Word", "word"), more("zz_word_2", "ZZ Also in Word", "word"), more("zz_scope", "ZZ Signed scope", "signed")] });
    await press(".secs-add");
    expect(await page.$$eval(".secs-picks b", (all) => all.map((one) => one.textContent))).toEqual(["ZZ Bank", "ZZ Filings", "ZZ Seal"]);
    expect(await page.$eval(".secs-left", (one) => one.textContent)).toBe("“ZZ In Word” and “ZZ Also in Word” are still Word files. Convert them in Setup › Templates › Sections first. “ZZ Signed scope” is a scope of work with a signature block, which nobody could sign. Take the block out in Setup › Templates › Sections first.");
    await button("Cancel", 'div[contains(@class,"modal")]');
    await press("::-p-xpath(//p[contains(.,'words of the third')])");
    await page.keyboard.press("End");
    await button("More");
    await button("From the library");
    expect(await page.$$eval('.tpl-pop-list [role="menuitem"]', (all) => all.map((one) => one.textContent))).toEqual(["ZZ Bank", "ZZ Filings", "ZZ Seal"]);
    await press('::-p-xpath(//*[@role="menuitem"][.="ZZ Seal"])');
    expect((await paper()).slice(-2)).toEqual(["ZZ SEAL", "ZZ wording of zz_seal."]);
  });

  it("a press on the empty paper under the text goes on writing in the last section that shows, also when it has no words yet", async () => {
    const below = async () => {
      const at = await page.$$eval(".tpl-paper .ProseMirror > *", (all) => Math.max(...all.map((one) => one.getBoundingClientRect().bottom)) + 300);
      const box = (await (await page.$(".tpl-paper .ProseMirror"))!.boundingBox())!;
      await page.mouse.click(box.x + box.width / 2, at);
      await settle();
    };
    await open({ contentJson: { type: "doc", content: [section("own", "Mine", {}, { type: "paragraph" })] } });
    await below();
    await page.keyboard.type("ZZ first words");
    expect(await paper()).toEqual(["ZZ first words"]);
    expect(await names()).toEqual(["Mine"]);
    const off = { ...numbered, use: "off" as const };
    await open({ contentJson: { type: "doc", content: [section("open", "Opening", { use: "required" }, line("ZZ opening")), section("own", "Mine", {}, { type: "paragraph" }), section("off", "Not on", off, line("ZZ not on"))] } });
    await below();
    expect(await page.$eval(".secs-item.on", (one) => one.textContent)).toContain("Mine");
    await page.keyboard.type("ZZ typed");
    await button("Insert field");
    await press(".tpl-field-search input");
    await page.keyboard.type("uen");
    await settle();
    await press('::-p-xpath(//*[@role="menuitem"][starts-with(.,"UEN")])');
    expect((await paper()).join("|")).toBe("ZZ opening|ZZ typed{{company.uen}}");
    // Its last words follow the library: it is chosen, and stays as it is.
    await open({ contentJson: { type: "doc", content: DOC.content!.slice(0, 3) } });
    await below();
    expect(await page.$eval(".secs-item.on", (one) => one.textContent)).toContain("Second");
  });

  it("what is set of a signature block goes when another section is chosen, also one that follows the library", async () => {
    const block: TiptapNode = { type: "oakSignature", attrs: { party: "section", title: "Director", showSignature: true, showName: true, showDate: true } };
    await open({ contentJson: { type: "doc", content: [section("two", "Second", numbered, line("SECOND"), line("{{> zz_acra}}")), section("sign", "Signatures", { repeat: "directors" }, line("ZZ signed"), block)] } });
    await press(".tpl-paper .tpl-sign");
    expect(await page.$(".tpl-sign.ProseMirror-selectednode")).not.toBeNull();
    for (const choose of [() => press(".secs-pick"), () => press(".tpl-paper .tpl-linked")]) {
      await press(".tpl-paper .tpl-sign");
      await choose();
      expect(await page.$eval(".secs-item.on", (one) => one.textContent)).toContain("Second");
      expect(await page.$(".tpl-sign.ProseMirror-selectednode")).toBeNull();
      expect(await page.$eval(".main, body", (one) => one.textContent)).not.toContain("Whose signature");
    }
  });

  it("makes its own copy, saves one to the library, removes with an Undo, and publishes what the list shows", async () => {
    await open();
    await (await page.$(row("Second")))!.$(".colsel button").then((one) => one!.click());
    await button("Make its own copy", MENU);
    expect(await toasts()).toContain("This template has its own copy now.");
    expect(await page.$(".tpl-linked")).toBeNull();
    await (await page.$(row("Third")))!.$(".colsel button").then((one) => one!.click());
    await button("Save to library", MENU);
    await page.waitForSelector(".tpl-linked");
    expect(await toasts()).toContain("Third is in the library.");
    // Its heading stays over the link and is not in what the library has: it stands on the paper once.
    expect((await paper()).filter((one) => one.includes("THIRD"))).toEqual(["3. THIRD"]);
    expect((await paper()).join("|")).toContain("ZZ words of the third.");
    await (await page.$(row("First")))!.$(".colsel button").then((one) => one!.click());
    await button("Remove", MENU);
    expect(await names()).toEqual(["Opening", "1. Second", "2. Third"]);
    await button("Undo", 'div[contains(@class,"toast")]');
    expect(await names()).toHaveLength(4);
    expect(await page.$eval(".tpl-status", (one) => one.textContent)).toBe("Not published yet. Publishing makes version 4.");
    await button("Publish");
    const sent = await page.evaluate(() => (window as unknown as { sent: { contentJson: string; seenVersion: number }[] }).sent.at(-1)!);
    expect(sent.seenVersion).toBe(3);
    const stored = JSON.parse(sent.contentJson) as TiptapNode;
    expect(stored.content!.map((node) => [node.type, node.attrs!.title])).toEqual([["oakSection", "Opening"], ["oakSection", "First"], ["oakSection", "Second"], ["oakSection", "Third"]]);
    expect(JSON.stringify(stored.content![2])).toContain("{{custom.bank}}");
    expect(JSON.stringify(stored.content![3])).toContain("{{> zz_shared}}");
    expect(await page.$eval(".tpl-status", (one) => one.textContent)).toBe("Version 4 is published. Documents already made never change.");
  });

  it("a section with headings can be split at them, and prints the same", async () => {
    const heading = (words: string): TiptapNode => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: words }] });
    await open({ contentJson: { type: "doc", content: [section("a", "Main text", { use: "required" }, heading("ZZ One"), line("ZZ first"), heading("ZZ Two"), line("ZZ second"))] } });
    const before = await page.$eval(".tpl-paper .ProseMirror", (one) => one.textContent);
    await press(".secs-pick");
    await button("Split at its headings");
    await button("Make 2 sections");
    expect(await names()).toEqual(["ZZ One", "ZZ Two"]);
    expect(await page.$eval(".tpl-paper .ProseMirror", (one) => one.textContent)).toBe(before);
  });

  it("a new template has one thing to do, and somebody who may not change templates only reads", async () => {
    await open({ contentJson: { type: "doc", content: [{ type: "paragraph" }] } });
    expect(await page.$$eval(".secs-add", (all) => all.map((one) => one.textContent))).toEqual(["Add section"]);
    expect(await page.$eval(".tpl-start", (one) => one.textContent)).toContain("Add the first section");
    await open({ canEdit: false });
    expect(await page.$$eval(".secs-grip, .secs-gap, .secs-add, .tpl-toolbar, .tpl-save-row, .secs-item .colsel, .secs-item input:not(:disabled)", (all) => all.length)).toBe(0);
    expect(await page.$eval(".tpl-paper .ProseMirror", (one) => one.getAttribute("contenteditable"))).toBe("false");
    await press(".secs-pick");
    expect(await page.$(".secs-item.on")).not.toBeNull();
    expect(await page.$eval(".tpl-side", (one) => one.textContent)).not.toMatch(/Change its words/);
    // A signature block or the services of an agreement, chosen as one piece, opens no settings.
    const sign: TiptapNode = { type: "oakSignature", attrs: { role: "Director", fields: ["signature", "name"] } };
    const services: TiptapNode = { type: "oakAgreement", attrs: { prints: { part: "services", newPage: false, align: null } } };
    for (const canEdit of [true, false]) {
      for (const node of [sign, services]) {
        await open({ canEdit, contentJson: { type: "doc", content: [section("a", "Main text", { use: "required" }, line("ZZ One"), node, line("ZZ Two"))] } });
        const cards = () => page.$$eval(".tpl-side .card", (all) => all.length);
        const before = await cards();
        await press(".tpl-paper .ProseMirror :is(.tpl-sign, .tpl-agr)");
        expect((await cards()) - before, node.type + canEdit).toBe(canEdit ? 1 : 0);
      }
    }
  });

  it("nothing scrolls sideways or in a box of its own at any width, with everything open", async () => {
    await open();
    await press(".secs-pick");
    await press(".tpl-toolbar-wrap > [aria-expanded]");
    try {
      for (const width of [360, 390, 768, 1101, 1440, 1920]) {
        await page.setViewport({ width, height: 900 });
        await settle();
        const seen = await page.evaluate(() => ({
          wide: document.documentElement.scrollWidth - innerWidth,
          boxes: [...document.querySelectorAll<HTMLElement>(".main *")].filter((one) => /auto|scroll/.test(getComputedStyle(one).overflowY + getComputedStyle(one).overflowX) && (one.scrollHeight - one.clientHeight > 1 || one.scrollWidth - one.clientWidth > 1)).map((one) => one.className),
          cut: [...document.querySelectorAll<HTMLElement>(".secs-row > *, .tpl-toolbar *")].filter((one) => one.getBoundingClientRect().right > innerWidth + 1).length,
        }));
        expect(seen, "at " + width).toEqual({ wide: expect.any(Number), boxes: [], cut: 0 });
        expect(seen.wide, "at " + width).toBeLessThanOrEqual(0);
      }
    } finally {
      await page.setViewport({ width: 1440, height: 1000 });
    }
  });
});

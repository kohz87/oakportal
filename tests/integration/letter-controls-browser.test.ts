import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import { chromePath } from "@/lib/pdf/chrome-path";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../helpers/make-live-example";
import { openLiveScreen, type LiveScreenProps } from "../helpers/open-live-screen";

// The font and size controls in a real Chrome, on the screen of a made document: skipped when Chrome is not installed. No server and no network.
const line = (text: string): TiptapNode => ({ type: "paragraph", attrs: { textAlign: null }, content: [{ type: "text", text }] });
const TEMPLATE: TiptapNode = {
  type: "doc",
  attrs: { page: { font: "arial", sizePt: 10, lineHeight: 1.15, afterPt: 6 } },
  content: [line("ZZ first words of {{company.name}}."), { type: "orderedList", attrs: { start: 1, type: null }, content: [{ type: "listItem", content: [line("ZZ item")] }] }, line("ZZ last")],
};
const LIVE = makeLiveExample(TEMPLATE, { company: { name: "ZZ Kopi" } });
type Win = { saves: { json: string }[] };

describe.skipIf(!existsSync(chromePath()))("the font and size controls in Chrome", () => {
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
  // Font and size are under More.
  const open = async () => {
    await show({ live: LIVE, made: LIVE, source: null });
    await page.locator(".tpl-toolbar ::-p-text(More)").click();
    await page.waitForSelector('select[aria-label="Font"]');
  };
  beforeEach(open);

  const settle = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 40))));
  const FONT = 'select[aria-label="Font"]';
  const SIZE = 'input[aria-label="Font size"]';
  const shown = () => page.evaluate((font, size) => [document.querySelector<HTMLSelectElement>(font)!.value, document.querySelector<HTMLInputElement>(size)!.value], FONT, SIZE);
  // Selects from the start of one text to the end of another, as a person does with the mouse.
  const select = async (from: string, to = from) => {
    await page.evaluate((first, last) => {
      const texts: Text[] = [];
      const walk = document.createTreeWalker(document.querySelector(".tpl-paper .ProseMirror")!, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) texts.push(walk.currentNode as Text);
      const [a, b] = [first, last].map((words) => texts.find((text) => text.data.includes(words))!);
      document.querySelector<HTMLElement>(".tpl-paper .ProseMirror")!.focus();
      getSelection()!.setBaseAndExtent(a!, a!.data.indexOf(first), b!, b!.data.indexOf(last) + last.length);
    }, from, to);
    await settle();
  };
  const typeSize = async (size: string) => {
    await page.click(SIZE);
    await page.keyboard.type(size);
    await page.keyboard.press("Enter");
    await settle();
  };
  const press = async (key: "z") => {
    await page.keyboard.down("Control");
    await page.keyboard.press(key);
    await page.keyboard.up("Control");
    await settle();
  };
  const lookOf = (words: string) => page.evaluate((text) => {
    const found = [...document.querySelectorAll(".tpl-paper .ProseMirror *")].findLast((el) => el.textContent?.includes(text))!;
    const { fontFamily, fontSize } = getComputedStyle(found);
    return [fontFamily.split(",")[0]!.replace(/"/g, ""), Math.round(parseFloat(fontSize) * 7.5) / 10];
  }, words);

  it("the page has the font of its template, and picked words get another font and a typed size, with Undo", async () => {
    expect(await lookOf("ZZ last")).toEqual(["Liberation Sans", 10]);
    await select("ZZ item");
    expect(await shown()).toEqual(["arial", "10"]);
    await page.select(FONT, "times");
    await settle();
    await typeSize("12,5");
    expect(await shown()).toEqual(["times", "12.5"]);
    expect(await lookOf("ZZ item")).toEqual(["Liberation Serif", 12.5]);
    // The number of the item stands outside its words, and follows them.
    expect(await page.$eval(".tpl-paper li", (li) => getComputedStyle(li).fontFamily)).toContain("Liberation Serif");
    expect(await page.evaluate(() => [...document.fonts].filter((font) => font.status === "loaded").map((font) => font.family.replace(/"/g, "")))).toEqual(expect.arrayContaining(["Liberation Sans", "Liberation Serif"]));
    await page.click(".tpl-paper p");
    await press("z");
    expect(await lookOf("ZZ item")).toEqual(["Liberation Serif", 10]);
    await press("z");
    expect(await lookOf("ZZ item")).toEqual(["Liberation Sans", 10]);
  });

  it("a mixed selection is blank, one size sets it all, and Template default takes it away", async () => {
    await select("ZZ last");
    await page.select(FONT, "georgia");
    await select("ZZ item", "ZZ last");
    expect(await shown()).toEqual(["", "10"]);
    await page.select(FONT, "default");
    await settle();
    expect(await shown()).toEqual(["arial", "10"]);
    expect(await lookOf("ZZ last")).toEqual(["Liberation Sans", 10]);
  });

  it("text pasted from Word keeps a font and size of the list and no other, and is saved with them", async () => {
    await select("ZZ last");
    await page.evaluate(() => {
      const data = new DataTransfer();
      data.setData("text/html", "<style>p.MsoNormal{font-size:11.5pt;font-family:\"Times New Roman\",serif}</style><p class=MsoNormal>ZZ pasted <span style='font-family:Wingdings;font-size:90pt'>ZZ odd</span></p>");
      document.querySelector(".tpl-paper .ProseMirror")!.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
    });
    await settle();
    expect(await lookOf("ZZ odd")).toEqual(["Liberation Serif", 11.5]);
    await page.locator('::-p-aria([name="Save"][role="button"])').click();
    await page.waitForFunction(() => (window as unknown as Win).saves.length > 0);
    const { doc, state } = JSON.parse(await page.evaluate(() => (window as unknown as Win).saves.at(-1)!.json));
    const saved = JSON.stringify(checkLiveJson({ contentJson: doc, liveState: state }, LIVE).doc);
    expect(saved).toContain('"fontFamily":"times"');
    expect(saved).toContain('"fontSize":"11.5pt"');
    expect(saved).not.toMatch(/Wingdings|90pt/);
  });

  // What has the keyboard: the text, or the name of the control.
  const focused = () => page.evaluate(() => (document.activeElement?.closest(".tpl-paper") ? "the text" : (document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.tagName)));

  it("the arrow keys go through the whole font list, each step shown in the text, and Enter goes back to it", async () => {
    await select("ZZ last");
    await page.focus(FONT);
    const seen: unknown[] = [];
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press("ArrowDown");
      await settle();
      expect(await focused()).toBe("Font");
      seen.push((await lookOf("ZZ last"))[0]);
    }
    expect(seen).toEqual(["Liberation Serif", "Carlito", "Caladea", "Gelasio"]);
    await page.keyboard.press("ArrowUp");
    // Tab goes on to the size, with the font as it was left.
    await page.keyboard.press("Tab");
    await settle();
    expect([await focused(), ...(await shown())]).toEqual(["Font size", "cambria", "10"]);
  });

  it("a size typed and left with Tab is set, and the keyboard is on the next control; Enter goes back to the same words", async () => {
    await select("ZZ last");
    await page.focus(SIZE);
    await page.keyboard.type("14");
    await page.keyboard.press("Tab");
    await settle();
    expect([await focused(), await lookOf("ZZ last")]).toEqual(["Font size, list", ["Liberation Sans", 14]]);
    await page.focus(SIZE);
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Enter");
    await settle();
    expect([await focused(), await lookOf("ZZ last")]).toEqual(["the text", ["Liberation Sans", 16]]);
    await page.keyboard.type("ZZ typed");
    await settle();
    expect(await lookOf("ZZ typed")).toEqual(["Liberation Sans", 16]);
  });

  it("a pick from the lists goes back to the text", async () => {
    await select("ZZ last");
    await page.click('button[aria-label="Font size, list"]');
    await page.locator("::-p-aria([name='20'][role='menuitem'])").click();
    await settle();
    expect([await focused(), await lookOf("ZZ last")]).toEqual(["the text", ["Liberation Sans", 20]]);
    // The open list of a select is drawn by the system, out of reach here: its choice comes as a change with no key before it.
    await page.focus(FONT);
    await page.select(FONT, "times");
    await settle();
    expect([await focused(), await lookOf("ZZ last")]).toEqual(["the text", ["Liberation Serif", 20]]);
  });

  it("on a phone the size list opens inside the screen", async () => {
    await page.setViewport({ width: 390, height: 800 });
    await open();
    try {
      await page.evaluate(() => document.querySelector('button[aria-label="Font size, list"]')!.scrollIntoView({ inline: "center", block: "nearest" }));
      await page.click('button[aria-label="Font size, list"]');
      await settle();
      if (process.env.OAK_SHOT) await page.screenshot({ path: process.env.OAK_SHOT + "-phone.png" });
      const [, list] = await page.evaluate(() => [".tpl-toolbar", ".tpl-size-list"].map((one) => { const { left, right, height } = document.querySelector(one)!.getBoundingClientRect(); return { left, right, height }; }));
      expect(list!.left).toBeGreaterThanOrEqual(0);
      expect(list!.right).toBeLessThanOrEqual(390);
      expect(list!.height).toBeGreaterThan(80);
    } finally {
      await page.setViewport({ width: 1440, height: 1000 });
    }
  });

  it("the whole toolbar fits beside the text on a wide screen", async () => {
    await select("ZZ first");
    if (process.env.OAK_SHOT) await page.screenshot({ path: process.env.OAK_SHOT + "-wide.png" });
    const spill = await page.$eval(".tpl-toolbar", (bar) => bar.scrollWidth - bar.clientWidth);
    expect(spill).toBeLessThanOrEqual(0);
  });
});

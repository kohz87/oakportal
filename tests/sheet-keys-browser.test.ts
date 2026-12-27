import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "./helpers/make-live-example";
import { openLiveScreen, type LiveScreenProps } from "./helpers/open-live-screen";
import { readSheetPages } from "./helpers/read-sheet-pages";

const WORDS = "the company hereby resolves consideration under agreement directors shall authorised notwithstanding any of and to be".split(" ");
const words = (count: number, from: number) => Array.from({ length: count }, (_, at) => WORDS[(at * 7 + from + Math.floor(at / 5)) % WORDS.length]).join(" ");
const paragraph = (count: number, from: number): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text: words(count, from) }] });
// Every page of this ends in the middle of a paragraph.
const DOC: TiptapNode = {
  type: "doc",
  content: [{ type: "oakSection", attrs: { id: "a", title: "ZZ a", use: "on", rule: null, numbered: false, pageBreakBefore: false, repeat: null }, content: [paragraph(300, 0), paragraph(420, 3), paragraph(420, 5), paragraph(420, 7)] }],
};

// The keys of an editor whose text stands on sheets, in a real Chrome: skipped when Chrome is not installed. No server and no network.
describe.skipIf(!existsSync(chromePath()))("writing over the end of a sheet in Chrome", () => {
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
  beforeEach(async () => {
    const live = makeLiveExample(DOC, {});
    await show({ live, made: live, source: null });
    await readSheetPages(page);
  });

  // Puts the cursor before the letter with this number in the whole text, spaces counted; below zero from its end.
  const put = (letter: number) =>
    page.evaluate((count) => {
      const text = document.querySelector<HTMLElement>(".ProseMirror")!;
      text.focus();
      const nodes: Text[] = [];
      const walk = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) nodes.push(walk.currentNode as Text);
      let left = count < 0 ? nodes.reduce((sum, node) => sum + node.length, 0) + count + 1 : count;
      const node = nodes.find((one) => (left <= one.length ? true : ((left -= one.length), false)))!;
      node.parentElement!.scrollIntoView({ block: "center" });
      getSelection()!.collapse(node, left);
    }, letter);
  // How many letters stand before the moving end of the selection, how many are selected, and where the cursor is on the screen.
  const cursor = () =>
    page.evaluate(() => {
      const chosen = getSelection()!;
      const before = document.createRange();
      before.setStart(document.querySelector(".ProseMirror")!, 0);
      before.setEnd(chosen.focusNode!, chosen.focusOffset);
      return { at: before.toString().length, chosen: chosen.toString().length, top: Math.round(chosen.getRangeAt(0).getClientRects()[0]?.top ?? -1) };
    });

  it.each([
    ["ArrowDown", 40, 1],
    ["ArrowUp", -40, -1],
  ] as const)("%s goes line by line over every sheet", async (key, start, way) => {
    await put(start);
    const total = await page.evaluate(() => document.querySelector(".ProseMirror")!.textContent!.length);
    let { at } = await cursor();
    let steps = 0;
    while (way > 0 ? at < total - 130 : at > 130) {
      await page.keyboard.press(key);
      const next = (await cursor()).at;
      expect((next - at) * way, "the step from letter " + at).toBeGreaterThan(0);
      expect((next - at) * way, "the step from letter " + at).toBeLessThan(200);
      at = next;
      steps++;
    }
    expect(steps).toBeGreaterThan(80);
  }, 60_000);

  it("Shift with an arrow selects over the end of a sheet, and typing there is taken back by one Undo", async () => {
    const [first] = await readSheetPages(page);
    const text = await page.evaluate(() => document.querySelector(".ProseMirror")!.textContent!);
    // The first letter of the second sheet, spaces counted.
    let start = 0;
    for (let seen = 0; seen < first!.text.length; start++) if (text[start] !== " ") seen++;
    await put(start - 30);
    await page.keyboard.down("Shift");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.up("Shift");
    const { at, chosen } = await cursor();
    expect(at).toBeGreaterThan(start);
    expect(at).toBeLessThan(start + 200);
    expect(chosen).toBeGreaterThan(30);
    await put(start - 30);
    await page.keyboard.type("ZZ");
    await readSheetPages(page);
    await page.keyboard.down("Control");
    await page.keyboard.press("z");
    await page.keyboard.up("Control");
    expect(await page.evaluate(() => document.querySelector(".ProseMirror")!.textContent!)).toBe(text);
  }, 60_000);

  it.each([
    ["the bottom margin", 0, -50, 0],
    ["the gap", 0, 5, 0],
    ["the top margin of the next page", 0, 80, 1],
    ["the side margin", 20, -400, 0],
  ])("a press in %s puts the cursor in the nearest line, and what is typed is kept", async (_where, across, down, sheet) => {
    await put(40);
    const place = await page.evaluate(
      (x, y) => {
        const first = document.querySelector(".oak-sheet")!;
        scrollBy(0, first.getBoundingClientRect().bottom - 500);
        const { left, width, bottom } = first.getBoundingClientRect();
        return { x: x ? left + x : left + width / 2, y: bottom + y };
      },
      across,
      down,
    );
    await page.mouse.click(place.x, place.y);
    const { top } = await cursor();
    expect(Math.abs(top - place.y)).toBeLessThan(130);
    expect(await page.evaluate((y) => [...document.querySelectorAll(".oak-sheet")].findIndex((one) => one.getBoundingClientRect().bottom > y), top)).toBe(sheet);
    await page.keyboard.type("QQ");
    expect((await page.evaluate(() => document.querySelector(".ProseMirror")!.textContent!)).split("QQ")).toHaveLength(2);
  }, 60_000);

  it("while a letter is put together from several keys nothing looks again and again, and the pages follow at its end", async () => {
    const [first] = await readSheetPages(page);
    await put(Math.round(first!.text.length * 1.15) - 60);
    await page.evaluate(() => {
      const counting = window as unknown as { timers: number };
      const { setTimeout: set } = window;
      counting.timers = 0;
      window.setTimeout = ((run: () => void, after?: number) => (counting.timers++, set(run, after))) as typeof window.setTimeout;
    });
    const keys = await page.createCDPSession();
    const compose = (text: string) => keys.send("Input.imeSetComposition", { text, selectionStart: text.length, selectionEnd: text.length });
    await compose("ni");
    await new Promise((done) => setTimeout(done, 2600));
    await compose("ni hao");
    await new Promise((done) => setTimeout(done, 1500));
    expect(await page.evaluate(() => (window as unknown as { timers: number }).timers)).toBeLessThan(40);
    const composed = String.fromCodePoint(0x4f60, 0x597d).repeat(90);
    await keys.send("Input.insertText", { text: composed });
    const sheets = await readSheetPages(page);
    expect(sheets.map(({ text }) => text).join("")).toContain(composed);
    expect(sheets[0]!.text).not.toBe(first!.text);
    for (const { height } of sheets) expect(Math.abs(height - 1122.5)).toBeLessThanOrEqual(1);
  }, 60_000);

  it("the line that is written stays where it is on the screen when it goes over to the next sheet", async () => {
    const [first] = await readSheetPages(page);
    // About a line before the end of the first sheet; the spaces are some more letters.
    await put(Math.round(first!.text.length * 1.15) - 60);
    const sheetOfCursor = () =>
      page.evaluate(() => {
        const { top } = getSelection()!.getRangeAt(0).getClientRects()[0]!;
        return [...document.querySelectorAll(".oak-sheet")].findIndex((sheet) => sheet.getBoundingClientRect().bottom > top);
      });
    expect(await sheetOfCursor()).toBe(0);
    await page.keyboard.type(words(60, 2) + " ");
    await readSheetPages(page);
    await page.keyboard.type(words(6, 4));
    const { top } = await cursor();
    await readSheetPages(page);
    expect(await sheetOfCursor()).toBe(1);
    expect(Math.abs((await cursor()).top - top)).toBeLessThanOrEqual(1);
  }, 60_000);
});

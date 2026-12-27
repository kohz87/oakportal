import { existsSync } from "node:fs";
import fc from "fast-check";
import puppeteer, { type Browser, type CDPSession, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { openTemplateScreen, type TemplateScreenProps } from "./helpers/open-template-screen";

const line = (words: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text: words }] });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content: [{ type: "oakSection", attrs: newSectionAttrs("a", "ZZ Terms", "on"), content }] });
const F = "{{zz_fee}}";
// Fields at the start and the end of a line, alone in it and next to each other, in a line of its own, a heading, a list and a table.
const words = fc.array(fc.constantFrom("ZZ ", "a", F, F, "{{company.name}}"), { minLength: 1, maxLength: 3 }).map((pieces) => pieces.join("").trim());
const block = fc.oneof(
  words.map(line),
  words.map((text): TiptapNode => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] })),
  fc.array(words, { minLength: 1, maxLength: 2 }).map((all): TiptapNode => ({ type: "bulletList", content: all.map((one) => ({ type: "listItem", content: [line(one)] })) })),
  fc.tuple(words, words).map((all): TiptapNode => ({ type: "table", content: [{ type: "tableRow", content: all.map((one) => ({ type: "tableCell", content: [line(one)] })) }] })),
);
type WithEditor = { editor: { state: { selection: { head: number } }; getText(options: object): string; commands: { focus(at: number): void; setTextSelection(at: number): void } } };

// The browser's own cursor and keys in a text with fields, in a real Chrome. Skipped when Chrome is not installed. No server and no network.
describe.skipIf(!existsSync(chromePath()))("the keys beside a field of a template, in Chrome", () => {
  let browser: Browser;
  let page: Page;
  let keys: CDPSession;
  let show: (props: TemplateScreenProps) => Promise<void>;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    ({ open: show } = await openTemplateScreen(page));
    keys = await page.createCDPSession();
  }, 60_000);
  afterAll(() => browser?.close());

  const head = () => page.evaluate(() => (document.querySelector(".tpl-paper .ProseMirror") as unknown as WithEditor).editor.state.selection.head);
  const text = () => page.evaluate(() => (document.querySelector(".tpl-paper .ProseMirror") as unknown as WithEditor).editor.getText({ blockSeparator: "\n" }).trimStart());
  // Puts the cursor before the letter with this number in the first line, with the text in focus.
  const put = async (letter: number) => {
    await page.focus(".tpl-paper .ProseMirror");
    await page.evaluate((at) => (document.querySelector(".tpl-paper .ProseMirror") as unknown as WithEditor).editor.commands.setTextSelection(2 + at), letter);
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 30))));
  };
  // Where the cursor is once it has moved, or after a while where it stayed.
  const after = (was: number) =>
    page.evaluate(async (from) => {
      const { editor } = document.querySelector(".tpl-paper .ProseMirror") as unknown as WithEditor;
      for (let tries = 0; tries < 60 && editor.state.selection.head === from; tries += 1) await new Promise((done) => setTimeout(done, 5));
      return editor.state.selection.head;
    }, was);

  // Counterexample found: behind a field that ends its line, ArrowRight stayed where it was however often it was pressed.
  it("every press of an arrow moves the cursor or leaves the line, from the start of a text to its end and back", async () => {
    await fc.assert(
      fc.asyncProperty(fc.array(block, { minLength: 1, maxLength: 3 }), async (blocks) => {
        await show({ contentJson: doc(line("aa"), ...blocks, line("bb")) });
        await put(0);
        const start = await head();
        const end = await page.evaluate(() => (document.querySelector(".tpl-paper .ProseMirror") as unknown as { editor: { state: { doc: { content: { size: number } } } } }).editor.state.doc.content.size - 2);
        for (const [key, goal, way] of [["ArrowRight", end, 1], ["ArrowLeft", start, -1]] as const) {
          for (let at = await head(); at !== goal; ) {
            await page.keyboard.press(key);
            const now = await after(at);
            expect((now - at) * way, key + " at " + at).toBeGreaterThan(0);
            at = now;
          }
        }
      }),
      { numRuns: 12 },
    );
  }, 180_000);

  // Regression: what was being composed had no width beside a field, and before one its first letter stayed in the text.
  it.each([
    ["before", "ZZ " + F, 3], ["before, at the start of the line", F + " w", 0], ["behind", "ZZ " + F + " w", 13], ["behind, at the end of the line", "ZZ " + F, 13], ["between two", F + F, 10], ["beside one alone, before", F, 0], ["beside one alone, behind", F, 10],
  ])("words of an input method are seen while they are composed, and nothing else is left: %s", async (_name, start, at) => {
    await show({ contentJson: doc(line(start), line("ZZ end")) });
    await put(at);
    let wide = 0;
    for (const letters of ["n", "ni", "nih"]) {
      await keys.send("Input.imeSetComposition", { text: letters, selectionStart: letters.length, selectionEnd: letters.length });
      await page.evaluate(() => new Promise((done) => setTimeout(done, 60)));
      const now = await page.evaluate((many) => {
        const { anchorNode, anchorOffset } = getSelection()!;
        const range = document.createRange();
        range.setStart(anchorNode!, Math.max(0, anchorOffset - many));
        range.setEnd(anchorNode!, anchorOffset);
        return { text: range.toString(), width: range.getBoundingClientRect().width };
      }, letters.length);
      expect(now.text).toBe(letters);
      expect(now.width).toBeGreaterThan(wide);
      wide = now.width;
    }
    await keys.send("Input.insertText", { text: "你好" });
    await page.evaluate(() => new Promise((done) => setTimeout(done, 80)));
    expect(await text()).toBe(start.slice(0, at) + "你好" + start.slice(at) + "\nZZ end");
  });

  // Regression: {{c}} is a field already, and the cursor was moved out of it after that letter.
  it("a field can be typed between its braces", async () => {
    await show({ contentJson: doc(line("ZZ "), line("ZZ end")) });
    await put(3);
    await page.keyboard.type("{{}}");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.type("company.name");
    expect(await text()).toBe("ZZ {{company.name}}\nZZ end");
  });
});

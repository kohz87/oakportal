import { existsSync, readFileSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { openTemplateScreen, type TemplateScreenProps } from "./helpers/open-template-screen";

const line = (words: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text: words }] });
const section = (id: string, title: string, attrs: Record<string, unknown>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, title, "on"), ...attrs }, content });
const LONG = "ZZ UX TEST words of a paragraph that is long enough to fill some lines of the paper, so that a page ends in the middle of it. ".repeat(4);
const DOC: TiptapNode = {
  type: "doc",
  attrs: { fields: [{ key: "zzAmount", label: "ZZ amount", type: "text", optional: true }] },
  content: [
    section("a", "ZZ Opening", {}, line("ZZ This letter is to {{company.name}} about {{zzAmount}}."), ...Array.from({ length: 5 }, (_, at) => line(at + " " + LONG))),
    section("b", "ZZ Terms", { pageBreakBefore: true }, line("ZZ first line of the terms with {{zzAmount}}."), line("ZZ second line")),
    section("c", "ZZ Directors", { repeat: "directors" }, line("ZZ signed by {{director.name}}")),
    ...Array.from({ length: 6 }, (_, at) => section("m" + at, "ZZ More " + at, {}, line("ZZ start " + at), ...Array.from({ length: 3 }, () => line(LONG)))),
  ],
};

// How a template is looked at and written in, in a real Chrome: skipped when Chrome is not installed. No server and no network.
describe.skipIf(!existsSync(chromePath()))("the editor of a template on the screen, in Chrome", () => {
  let browser: Browser;
  let page: Page;
  let show: (props: TemplateScreenProps) => Promise<void>;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    ({ open: show } = await openTemplateScreen(page));
    // In the letters of the app, whose width decides what fits in a row.
    const font = readFileSync("node_modules/next/dist/next-devtools/server/font/geist-latin.woff2").toString("base64");
    await page.addStyleTag({ content: "@font-face{font-family:ZZGeist;font-weight:100 900;src:url(data:font/woff2;base64," + font + ")}:root{--font-geist:ZZGeist}" });
  }, 60_000);
  afterAll(() => browser?.close());
  beforeEach(async () => {
    await page.mouse.move(0, 0);
    await page.setViewport({ width: 1440, height: 900 });
  });
  const settle = (ms = 80) => page.evaluate((wait) => new Promise((done) => requestAnimationFrame(() => setTimeout(done, wait))), ms);
  const button = async (words: string, inside = "body") => {
    await page.evaluate((words, inside) => [...document.querySelectorAll<HTMLButtonElement>(inside + " button")].find((one) => one.textContent!.trim() === words)!.click(), words, inside);
    await settle();
  };
  const paged = () => page.waitForFunction(() => Number(document.querySelector<HTMLElement>(".oak-paper")?.dataset.pages) > 1);
  const open = async (contentJson = DOC) => {
    await show({ contentJson });
    if (contentJson === DOC) await paged();
    await settle(500);
  };
  const shot = async (name: string) => void (process.env.ZZ_SHOT && (await page.screenshot({ path: process.env.ZZ_SHOT + "/" + name + ".png" })));
  // Puts the cursor after so many letters of the first line that begins with these words.
  const cursor = async (words: string, letters: number) => {
    await page.evaluate(
      (words, letters) => {
        const walk = document.createTreeWalker(document.querySelector(".tpl-paper .ProseMirror")!, NodeFilter.SHOW_TEXT);
        while (walk.nextNode()) {
          const text = walk.currentNode as Text;
          if (!text.data.startsWith(words)) continue;
          document.querySelector<HTMLElement>(".tpl-paper .ProseMirror")!.focus();
          getSelection()!.collapse(text, letters);
          return;
        }
        throw new Error("no " + words);
      },
      words,
      letters,
    );
    await settle();
  };
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

  it("shows where a field goes in while the menu is open, and puts it behind the word the cursor is in", async () => {
    await open();
    await cursor("ZZ second line", 5);
    await button("Insert field", ".tpl-toolbar");
    const mark = await page.$eval(".tpl-insert-mark", (one) => ({ before: one.previousSibling?.textContent, box: one.getBoundingClientRect().width }));
    expect(mark).toEqual({ before: "ZZ second", box: 0 });
    await shot("marker");
    const boxes = await page.evaluate(() => [".tpl-insert-mark", ".tpl-field-pop", ".tpl-save-row"].map((one) => document.querySelector(one)!.getBoundingClientRect().toJSON() as DOMRect));
    expect(boxes[0]!.right <= boxes[1]!.left || boxes[0]!.left >= boxes[1]!.right || boxes[0]!.bottom <= boxes[1]!.top).toBe(true);
    expect(boxes[0]!.bottom).toBeLessThan(boxes[2]!.top);
    await page.type(".tpl-field-search input, input.tpl-field-search, .tpl-field-pop input", "ZZ am");
    await settle();
    expect(await page.$(".tpl-insert-mark")).not.toBeNull();
    await page.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>(".tpl-field-pop button")].find((one) => one.textContent!.startsWith("ZZ amount"))!.click());
    await settle();
    expect(await page.$(".tpl-insert-mark")).toBeNull();
    expect(await page.$$eval(".tpl-paper .ProseMirror p", (all) => all.map((one) => one.textContent).filter((one) => one!.startsWith("ZZ second")))).toEqual(["ZZ second {{zzAmount}} line"]);
    // Regression: one Undo took the field out and left the cursor behind the word.
    await page.keyboard.down("Control");
    await page.keyboard.press("z");
    await page.keyboard.up("Control");
    await settle();
    expect(await page.evaluate(() => { const at = getSelection()!; return [(at.anchorNode as Text).data, at.anchorOffset]; })).toEqual(["ZZ second line", 5]);
  });

  it("says beside a field what it is, on hover and while the cursor is in it, and Escape hides it", async () => {
    await open();
    const card = () => page.$$eval(".tpl-field-card", (all) => all.map((one) => [...one.children].map((part) => part.textContent)));
    await page.hover('.tpl-paper [data-key="zzAmount"]');
    await page.waitForSelector(".tpl-field-card");
    expect(await card()).toEqual([["ZZ amount", "Asked in each document", "May stay blank", "Used in 2 places"]]);
    await shot("card");
    await page.keyboard.press("Escape");
    await settle();
    expect(await card()).toEqual([]);
    await page.click('.tpl-paper [data-key="company.name"]');
    await settle(400);
    expect(await card()).toEqual([["Company name", "Filled in from the company record", "Nothing to fill in", "Used in 1 place"]]);
    await cursor("ZZ second line", 2);
    await page.mouse.move(0, 0);
    await settle(400);
    expect(await card()).toEqual([]);
  });

  it("a chosen section starts between the toolbar and the bar at the foot, also one that starts on a new page", async () => {
    for (const [width, height] of [[1440, 900], [1920, 1080], [720, 450]] as const) {
      await page.setViewport({ width, height });
      await open();
      for (const name of ["ZZ Terms", "ZZ More 3", "ZZ Directors", "ZZ Opening"]) {
        await page.evaluate((name) => [...document.querySelectorAll<HTMLButtonElement>(".secs-pick")].find((one) => one.querySelector("b")!.textContent === name)!.click(), name);
        await settle(1300);
        const seen = await page.evaluate(() => {
          const walk = document.createTreeWalker(document.querySelector(".tpl-sec-on")!, NodeFilter.SHOW_TEXT);
          while (walk.nextNode()) if ((walk.currentNode as Text).data.trim() !== "") break;
          const range = document.createRange();
          range.selectNodeContents(walk.currentNode);
          const bar = document.querySelector(".tpl-toolbar")!;
          return { top: range.getClientRects()[0]!.top, bottom: range.getClientRects()[0]!.bottom, head: Math.max(0, bar.getBoundingClientRect().bottom), foot: document.querySelector(".tpl-save-row")!.getBoundingClientRect().top };
        });
        expect(seen.top, name + " at " + width).toBeGreaterThanOrEqual(seen.head);
        expect(seen.bottom, name + " at " + width).toBeLessThanOrEqual(seen.foot);
      }
      await shot("chosen-" + width);
    }
  });

  it("the pages end where they do on paper at every size, nothing scrolls sideways, and the size is kept", async () => {
    await page.setViewport({ width: 1920, height: 1080 });
    await open();
    // The words that start each page: where the room before it stands.
    const starts = () =>
      page.evaluate(() => {
        const sheets = [...document.querySelectorAll(".oak-sheet")].map((one) => one.getBoundingClientRect());
        const found = new Map<number, string>();
        const walk = document.createTreeWalker(document.querySelector(".tpl-paper .ProseMirror")!, NodeFilter.SHOW_TEXT);
        const range = document.createRange();
        while (walk.nextNode()) {
          const text = walk.currentNode as Text;
          for (const { index } of text.data.matchAll(/\S+/g)) {
            range.setStart(text, index);
            range.setEnd(text, index + 1);
            const box = range.getBoundingClientRect();
            const at = sheets.findIndex((one) => box.top >= one.top && box.bottom <= one.bottom);
            if (box.height > 0 && !found.has(at)) found.set(at, text.data.slice(index, index + 30));
          }
        }
        return [...found];
      });
    const usual = await starts();
    expect(usual.length).toBeGreaterThan(3);
    expect(usual.map(([at]) => at)).not.toContain(-1);
    const seen = new Set<string>();
    const now = () => page.$eval(".tpl-zoom-now", (one) => one.textContent!);
    await button("Fit width", ".tpl-zoom");
    for (let count = 0; count < 14; count++) {
      seen.add(await now());
      await settle(500);
      expect(await starts(), await now()).toEqual(usual);
      expect(await overflow()).toBeLessThanOrEqual(0);
      if (await page.$eval('.tpl-zoom [aria-label="Smaller"]', (one) => (one as HTMLButtonElement).disabled)) break;
      await page.click('.tpl-zoom [aria-label="Smaller"]');
      await settle();
    }
    expect(seen.size).toBeGreaterThan(5);
    expect(await now()).toBe("50%");
    expect(await page.evaluate(() => localStorage.getItem("oakportal.editor.zoom"))).toBe("0.5");
    await open();
    expect(await now()).toBe("50%");
    await page.click(".tpl-zoom-now");
    await settle();
    expect(await now()).toBe("100%");
  });

  it("somebody who may only read has the size of the pages too, and no other bar", async () => {
    await show({ contentJson: DOC, canEdit: false });
    await paged();
    await settle(300);
    expect(await page.$(".tpl-toolbar, .tpl-save-row")).toBeNull();
    await page.click('.tpl-zoom [aria-label="Smaller"]');
    await settle();
    expect(await page.$eval(".tpl-zoom-now", (one) => one.textContent)).toBe("90%");
    await shot("reader");
    await page.click(".tpl-zoom-now");
  });

  it("the list of sections hides and gives the paper its room", async () => {
    await open();
    const wide = () => page.$eval(".oak-sheets-room", (one) => one.clientWidth);
    const before = await wide();
    await button("Hide sections", ".tpl-save-row");
    await settle(300);
    expect(await page.$(".secs-pick")).toBeNull();
    expect(await wide()).toBeGreaterThan(before + 200);
    await button("Fit width", ".tpl-zoom");
    await settle(300);
    await shot("folded-fit");
    await page.evaluate(() => void (document.documentElement.dataset.theme = "dark"));
    await page.hover('.tpl-paper [data-key="zzAmount"]');
    await settle(500);
    await shot("folded-dark");
    await page.evaluate(() => void delete document.documentElement.dataset.theme);
    expect(await overflow()).toBeLessThanOrEqual(0);
    await page.click(".tpl-zoom-now");
    await button("Show sections", ".tpl-save-row");
    expect(await page.$(".secs-pick")).not.toBeNull();
  });

  // Regression: Hide stood on the list and Show at the top of the page, each on a button that went away with the keyboard on it.
  it("the list is hidden and shown from the middle of the page with the keyboard, which stays on the button", async () => {
    await open();
    await page.evaluate(() => window.scrollTo(0, 2000));
    await settle();
    const at = () => page.evaluate(() => ({ says: document.activeElement!.textContent, isOpen: document.activeElement!.getAttribute("aria-expanded"), isSeen: document.activeElement!.getBoundingClientRect().bottom <= innerHeight && document.activeElement!.getBoundingClientRect().top >= 0 }));
    await page.evaluate(() => [...document.querySelectorAll("button")].find((one) => one.textContent === "Hide sections")!.focus());
    expect(await at()).toEqual({ says: "Hide sections", isOpen: "true", isSeen: true });
    await page.keyboard.press("Enter");
    await settle(300);
    expect(await at()).toEqual({ says: "Show sections", isOpen: "false", isSeen: true });
    expect(await page.$(".secs-pick")).toBeNull();
    await page.keyboard.press("Enter");
    await settle(300);
    expect(await at()).toEqual({ says: "Hide sections", isOpen: "true", isSeen: true });
    expect(await page.$(".secs-pick")).not.toBeNull();
  });

  // Regression: with Fit width the page was two windows further down after Hide.
  it("the line at the top of the window stays there when the list is hidden and shown, the pages get another size, and the window another width", async () => {
    for (const [width, height] of [[1440, 900], [1920, 1080], [720, 900]] as const) {
      await page.setViewport({ width, height });
      await show({ contentJson: { type: "doc", content: [0, 1, 2].map((part) => section("s" + part, "ZZ Part " + part, {}, ...Array.from({ length: 16 }, (_, at) => line("ZZ" + part + "." + at + " " + "ZZ UX TEST the Company keeps its minutes and registers. ".repeat(2 + (at % 3)))))) } });
      await paged();
      await settle(300);
      await button("Fit width", ".tpl-zoom");
      await settle(400);
      await page.evaluate(() => window.scrollTo(0, 2600));
      await settle(200);
      // The first line in sight, by its paragraph and how far into it.
      const first = await page.evaluate(() => {
        const edge = document.querySelector(".tpl-toolbar")!.getBoundingClientRect().bottom;
        const all = [...document.querySelectorAll<HTMLElement>(".tpl-paper .ProseMirror p")];
        return all.findIndex((one) => one.getBoundingClientRect().top >= edge);
      });
      const place = () => page.evaluate((at) => document.querySelectorAll<HTMLElement>(".tpl-paper .ProseMirror p")[at]!.getBoundingClientRect().top, first);
      const before = await place();
      // What stands between the line at the top and this one grows with the page.
      const same = async (what: string) => expect(Math.abs((await place()) - before), what + " at " + width).toBeLessThan(110);
      const press = async (words: string, inside: string) => {
        await button(words, inside);
        await settle(500);
        await same(words);
      };
      await press("Hide sections", ".tpl-save-row");
      await press("Show sections", ".tpl-save-row");
      await press("Hide sections", ".tpl-save-row");
      await page.click('.tpl-zoom [aria-label="Smaller"]');
      await settle(500);
      await same("Smaller");
      await press("Fit width", ".tpl-zoom");
      await page.setViewport({ width: width - 60, height });
      await settle(500);
      await same("a narrower window");
      await press("Show sections", ".tpl-save-row");
      await page.click(".tpl-zoom-now");
      await settle();
    }
  });

  it("on a phone, where the menu lies over the marker, says in words where the field goes in", async () => {
    await page.setViewport({ width: 390, height: 800 });
    await open();
    await cursor("ZZ second line", 5);
    await button("Insert field", ".tpl-toolbar");
    expect(await page.$eval(".tpl-field-where", (one) => (one as HTMLElement).innerText)).toBe("Goes in after “second”");
    await shot("where-390");
    await page.setViewport({ width: 1440, height: 900 });
    await settle();
    expect(await page.$eval(".tpl-field-where", (one) => getComputedStyle(one).display)).toBe("none");
  });

  // Regression: the status came with its words in it, which is often not read out, and the mouse spoke too.
  it("tells a screen reader of the field the cursor is in, by a line that was there before, and not of the one under the mouse", async () => {
    await open();
    const said = () => page.$eval(".tpl-editor > p[role=status]", (one) => one.textContent);
    await page.evaluate(() => document.querySelector(".tpl-editor > p[role=status]")!.setAttribute("data-zz", ""));
    expect(await said()).toBe("");
    await page.hover('.tpl-paper [data-key="zzAmount"]');
    await page.waitForSelector(".tpl-field-card[aria-hidden=true]");
    expect(await said()).toBe("");
    await page.click('.tpl-paper [data-key="company.name"]');
    await settle(400);
    expect(await said()).toBe("Company name. Filled in from the company record. Nothing to fill in. Used in 1 place");
    expect(await page.$(".tpl-editor > p[role=status][data-zz]")).not.toBeNull();
  });

  it("at 200% zoom the tools take one row, and More lies over the paper without moving it", async () => {
    await page.setViewport({ width: 720, height: 450 });
    await open();
    await cursor("ZZ second line", 5);
    const rows = () => page.$eval(".tpl-toolbar", (bar) => bar.getBoundingClientRect().height);
    expect(await rows()).toBeLessThan(60);
    const place = () => page.$eval(".tpl-paper .ProseMirror", (one) => Math.round(one.getBoundingClientRect().top));
    const before = await place();
    await shot("tools-720");
    await button("More", ".tpl-toolbar");
    expect(await place()).toBe(before);
    await shot("more-720");
    await page.evaluate(() => void (document.documentElement.dataset.theme = "dark"));
    await settle();
    await shot("more-720-dark");
    await page.evaluate(() => void delete document.documentElement.dataset.theme);
    const more = await page.$eval(".tpl-toolbar-more", (one) => ({ bottom: one.getBoundingClientRect().bottom, wide: one.scrollWidth - one.clientWidth }));
    expect(more.bottom).toBeLessThan(450);
    expect(more.wide).toBeLessThanOrEqual(0);
    expect(await overflow()).toBeLessThanOrEqual(0);
  });

  it("the line that is typed in stays clear of the bar at the foot", async () => {
    await page.setViewport({ width: 1440, height: 600 });
    await open();
    await cursor("ZZ second line", 14);
    for (let count = 0; count < 25; count++) {
      await page.keyboard.press("Enter");
      // The new line before anything is typed in it, which the editor scrolls to by itself.
      const empty = await page.evaluate(() => {
        const { anchorNode: at } = getSelection()!;
        const line = (at instanceof Element ? at : at!.parentElement!).closest("p")!;
        return { line: line.getBoundingClientRect().bottom, foot: document.querySelector(".tpl-save-row")!.getBoundingClientRect().top };
      });
      expect(empty.line).toBeLessThanOrEqual(empty.foot);
      await page.keyboard.type("ZZ");
      const at = await page.evaluate(() => ({ line: getSelection()!.getRangeAt(0).getBoundingClientRect().bottom, foot: document.querySelector(".tpl-save-row")!.getBoundingClientRect().top }));
      expect(at.line).toBeLessThanOrEqual(at.foot);
    }
  });

  it("no box of New field is cut by its buttons when it has the keyboard, on a low screen too", async () => {
    await page.setViewport({ width: 720, height: 450 });
    await open();
    await cursor("ZZ second line", 5);
    await button("Insert field", ".tpl-toolbar");
    await button("New field", ".tpl-field-pop").catch(() => page.click(".tpl-field-new"));
    await page.waitForSelector(".tpl-field-form");
    await button("More", ".tpl-field-form");
    await shot("new-field-720");
    for (let count = 0; count < 9; count++) {
      await page.keyboard.press("Tab");
      await settle();
      const at = await page.evaluate(() => {
        const one = document.activeElement!;
        const foot = document.querySelector(".tpl-field-form > .acts")!;
        return foot.contains(one) || !one.closest(".tpl-field-form") ? null : { bottom: one.getBoundingClientRect().bottom, foot: foot.getBoundingClientRect().top, what: one.outerHTML.slice(0, 80) };
      });
      if (at) expect(at.bottom, at.what).toBeLessThanOrEqual(at.foot);
    }
    await shot("new-field-720-end");
  });
});

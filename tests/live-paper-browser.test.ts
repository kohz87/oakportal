import { existsSync } from "node:fs";
import fc from "fast-check";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { chromePath } from "@/lib/pdf/chrome-path";
import { FONT_KEYS } from "@/lib/templates/letter/document-fonts";
import { pageLetterOf } from "@/lib/templates/letter/page-letter-of";
import { printedTextWidth } from "@/lib/templates/sheets/printed-text-width";
import { sheetBox } from "@/lib/templates/sheets/sheet-box";
import type { TiptapMark, TiptapNode } from "@/lib/templates/tiptap-types";
import { wrapDocumentHtml } from "@/server/generation/wrap-document-html";
import { makeLiveExample } from "./helpers/make-live-example";
import { openLiveScreen, type LiveScreenProps } from "./helpers/open-live-screen";

const BOLD: TiptapMark = { type: "bold" };
const DATA = { zzVenue: "10 Kopi Lane", agreedPrice: "S$1,250.00", chairmanOfTheMeeting: "ZZ Siti Rahman binte Kassim", company: { name: "ZZ Kopi Lane Holdings Pte. Ltd." } };
const KEYS = ["zzVenue", "agreedPrice", "chairmanOfTheMeeting", "company.name"];
const word = fc.constantFrom("the", "company", "hereby", "resolves", "a", "of", "consideration", "under", "ZZ", "and");
const glue = fc.constantFrom(["", ""], ["(", ")"], ["", ","], ["", "."], ["“", "”"], ["", "-year"]);
const piece = fc.oneof(
  { weight: 3, arbitrary: fc.tuple(word, fc.boolean()).map(([text, bold]) => ({ text, bold })) },
  { weight: 1, arbitrary: fc.tuple(fc.constantFrom(...KEYS), glue, fc.boolean()).map(([key, [before, after], bold]) => ({ text: before + "{{" + key + "}}" + after, bold })) },
);
const paragraph = fc.array(piece, { minLength: 25, maxLength: 60 }).map((all): TiptapNode => ({
  type: "paragraph",
  attrs: { textAlign: null },
  content: all.map(({ text, bold }, at) => ({ type: "text", text: at < all.length - 1 ? text + " " : text, ...(bold ? { marks: [BOLD] } : {}) })),
}));
const margin = fc.integer({ min: 12, max: 35 });

// The page a document is filled in and edited on (LiveDesk), in a real Chrome: skipped when Chrome is not installed. No server and no network.
describe.skipIf(!existsSync(chromePath()))("the page of a live document in Chrome", () => {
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
  // Leaves the page this much room, as the app's frame does. 1211 px is what a 1440 px screen leaves.
  const setRoom = (width: string) => page.evaluate((room) => void document.querySelector<HTMLElement>("#app")!.setAttribute("style", `width:${room};max-width:none;padding:0;margin:0;box-sizing:border-box`), width);
  // How high each paragraph is and where its last word ends, on the page or, in a frame beside it, in the made document at this width.
  const shapes = (width?: number) =>
    page.evaluate((made) => {
      const top = made ? document.querySelector<HTMLIFrameElement>("#made")!.contentDocument! : document;
      if (made) top.querySelector<HTMLElement>("main")!.style.width = made + "px";
      return [...top.querySelectorAll(made ? "main p" : ".tpl-paper .ProseMirror p")].map((block) => {
        const range = top.createRange();
        const walk = top.createTreeWalker(block, NodeFilter.SHOW_TEXT);
        while (walk.nextNode()) if (walk.currentNode.textContent!.trim()) range.selectNodeContents(walk.currentNode);
        const box = block.getBoundingClientRect();
        return [Math.round(box.height), Math.round([...range.getClientRects()].at(-1)!.right - box.left)];
      });
    }, width);
  const showMade = (html: string) =>
    page.evaluate(async (code) => {
      document.querySelector("#made")?.remove();
      const frame = Object.assign(document.createElement("iframe"), { id: "made", width: "1200", height: "900" });
      document.body.append(frame);
      const inside = frame.contentDocument!;
      inside.open();
      inside.write(code);
      inside.close();
      const faces = [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules]).filter((rule) => rule instanceof CSSFontFaceRule).map((rule) => rule.cssText);
      inside.head.append(Object.assign(inside.createElement("style"), { textContent: "*{font-kerning:none}" + faces.join("") }));
      inside.body.getBoundingClientRect();
      await inside.fonts.ready;
      await new Promise((done) => setTimeout(done, 30));
    }, html);

  it("breaks its lines where the made document does, for any text, font, page size and margins, the workspace's or its own", async () => {
    // Letters that stand against a value are drawn a little closer to it in the made document: less than a pixel each.
    await page.addStyleTag({ content: ".tpl-paper *{font-kerning:none!important}" });
    let compared = 0;
    await fc.assert(
      fc.asyncProperty(fc.array(paragraph, { minLength: 3, maxLength: 5 }), fc.constantFrom(...FONT_KEYS), fc.constantFrom(9, 10, 11, 12.5), fc.constantFrom("A4", "LETTER"), margin, margin, fc.boolean(), fc.constantFrom("1211px", "1420px"), async (content, font, sizePt, pageSize, left, right, own, room) => {
        await setRoom(room);
        const margins = { top: 25, right, bottom: 25, left };
        const live = makeLiveExample({ type: "doc", attrs: { page: { font, sizePt, lineHeight: 1.15, afterPt: 6 }, letter: "now", ...(own ? { margins } : {}) }, content }, DATA);
        await show({ live, made: live, source: null, paper: { pageSize, margins: own ? { top: 25, right: 20, bottom: 25, left: 20 } : margins } });
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
        const width = await page.$eval(".tpl-paper .ProseMirror", (el) => el.getBoundingClientRect().width);
        // The width Chrome prints: whole points, up to the next pixel; with margins of its own the millimetres.
        const printed = sheetBox({ pageSize, margins, own, textWidthMm: printedTextWidth(pageSize, margins, "gelasio") });
        expect(Math.abs(width - printed.textWidth)).toBeLessThan(0.1);
        await showMade(wrapDocumentHtml(renderLiveHtml(live), pageLetterOf(live.doc) ?? undefined));
        const [shown, made, narrower, wider] = [await shapes(), await shapes(width), await shapes(width - 1), await shapes(width + 1)];
        for (const [at, [height, end]] of shown.entries()) {
          // Whether a word that fits by less than a pixel still does is up to rounding.
          if (`${narrower[at]}` !== `${made[at]}` || `${wider[at]}` !== `${made[at]}`) continue;
          compared += 1;
          expect(height, "height of paragraph " + at).toBe(made[at]![0]);
          expect(Math.abs(end! - made[at]![1]!), "end of paragraph " + at).toBeLessThanOrEqual(1);
        }
      }),
      { numRuns: 40, endOnFailure: true },
    );
    expect(compared).toBeGreaterThan(60);
  }, 120_000);

  it("gets smaller beside the questions on a narrow screen, and nothing is wider than the page", async () => {
    const live = makeLiveExample({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "At {{zzVenue}}" }] }] }, DATA);
    await show({ live, made: live, source: null, paper: { pageSize: "LETTER", margins: { top: 25, right: 20, bottom: 25, left: 20 } } });
    for (const width of [900, 1000, 1100]) {
      await setRoom(width + "px");
      // The paper is made smaller before the browser paints.
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 0))));
      const [side, paper, right] = await page.evaluate(() => {
        const [one, two] = [".live-side", ".tpl-paper"].map((name) => document.querySelector(name)!.getBoundingClientRect());
        return [one!.width, two!.width, one!.right];
      });
      expect(side).toBeCloseTo(300, 0);
      // 28 px between the two, and 16 px of ground at each side of the paper.
      expect(paper).toBeCloseTo(width - 360, 0);
      expect(right).toBeLessThanOrEqual(width + 0.5);
    }
  });
});

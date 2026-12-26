import { existsSync } from "node:fs";
import fc from "fast-check";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { fieldPlaceholder } from "@/lib/templates/field-look/field-placeholder";
import { FONT_KEYS } from "@/lib/templates/letter/document-fonts";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapMark, TiptapNode } from "@/lib/templates/tiptap-types";
import { openTemplateScreen, type TemplateScreenProps } from "./helpers/open-template-screen";

const text = (words: string, ...marks: TiptapMark[]): TiptapNode => ({ type: "text", text: words, ...(marks.length > 0 ? { marks } : {}) });
const line = (...content: TiptapNode[]): TiptapNode => ({ type: "paragraph", attrs: { textAlign: null }, content });
const prints = (date: string | null, letterCase: string | null = null): TiptapMark => ({ type: "fieldLook", attrs: { date, letterCase, paragraphs: false } });
const PAGE = { font: "arial", sizePt: 10, lineHeight: 1.15, afterPt: 6 };
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", attrs: { page: PAGE, letter: "now" }, content });
const RESOLUTION = doc(
  line(text("{{company.name}}", { type: "bold" }), text(" ({{company.uen}})")),
  line(text("Dated this "), text("{{resolutionDate}}", prints("d")), text(" day of "), text("{{resolutionDate}}", prints("MMMM")), text(", "), text("{{resolutionDate}}", prints("yyyy"))),
  line(text("{{chairman}}", { type: "textStyle", attrs: { fontFamily: "times", fontSize: "14pt" } }, prints(null, "upper"))),
  line(text("{{> zz_terms}}")),
  { type: "oakSection", attrs: { ...newSectionAttrs("dir", "Directors", "required"), repeat: "directors" }, content: [line(text("{{director.name}} for {{company.name}}"))] },
);

// The template editor in a real Chrome: skipped when Chrome is not installed. No server and no network.
describe.skipIf(!existsSync(chromePath()))("the template editor in Chrome", () => {
  let browser: Browser;
  let page: Page;
  let open: (props: TemplateScreenProps) => Promise<void>;
  let reload: () => Promise<void>;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 1000 });
    ({ open, reload } = await openTemplateScreen(page));
  }, 60_000);
  afterAll(() => browser?.close());

  const settle = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 60))));
  // Leaves the page this much room, as the app's frame does; "" for as much as the test page has. 1211 px is what a 1440 px screen leaves.
  const setRoom = (width: string) => page.evaluate((room) => void document.querySelector<HTMLElement>("#app")!.setAttribute("style", room && `width:${room};max-width:none;padding:0;margin:0;box-sizing:border-box`), width);
  // Each field of the page: what stands for it, and how it is drawn.
  const fields = () =>
    page.$$eval(".tpl-paper .oak-field", (all) =>
      all.map((one) => {
        const { fontFamily, fontSize, fontWeight } = getComputedStyle(one, one.matches(".tpl-token-named") ? "::before" : undefined);
        return { shown: (one as HTMLElement).dataset.label ?? one.textContent, font: fontFamily.split(",")[0]!.replace(/"/g, ""), pt: Math.round(parseFloat(fontSize) * 7.5) / 10, bold: Number(fontWeight) > 400, ground: getComputedStyle(one).backgroundColor, line: getComputedStyle(one).borderBottomStyle, on: one.classList.contains("oak-field-on") };
      }),
    );

  it("a field stands under its name in the font, size, weight and letters it prints in, on the green of a filled in one, and the parts of a date differ", async () => {
    await open({ contentJson: RESOLUTION });
    const seen = await fields();
    expect(seen.map(({ shown, font, pt, bold }) => [shown, font, pt, bold])).toEqual([
      ["Company name", "Liberation Sans", 10, true],
      ["UEN", "Liberation Sans", 10, false],
      ["Resolution date (25)", "Liberation Sans", 10, false],
      ["Resolution date (December)", "Liberation Sans", 10, false],
      ["Resolution date (2026)", "Liberation Sans", 10, false],
      ["CHAIRMAN", "Liberation Serif", 14, false],
      ["Director name", "Liberation Sans", 10, false],
      ["Company name", "Liberation Sans", 10, false],
    ]);
    expect(new Set(seen.map(({ ground }) => ground))).toEqual(new Set(["rgb(220, 252, 231)"]));
    // Only what prints for each director has the dotted line, and what is no field is grey.
    expect(seen.map((one) => one.line === "dotted")).toEqual([false, false, false, false, false, false, true, false]);
    expect(await page.$$eval(".tpl-paper .tpl-token", (all) => all.map((one) => [one.textContent, getComputedStyle(one).backgroundColor]))).toEqual([["{{> zz_terms}}", "rgb(237, 237, 240)"]]);
  });

  it("a selected field has an edge; the one the cursor is in shows its code in the same letters", async () => {
    await open({ contentJson: RESOLUTION });
    await page.focus(".tpl-paper .ProseMirror");
    await page.keyboard.down("Control");
    await page.keyboard.press("a");
    await page.keyboard.up("Control");
    await settle();
    expect((await fields()).every((one) => one.on)).toBe(true);
    await page.click(".tpl-paper .oak-field");
    await settle();
    expect((await fields()).map(({ shown, on, font, pt }) => [shown, on, font, pt])[0]).toEqual(["{{company.name}}", true, "Liberation Sans", 10]);
    expect((await fields()).slice(1).some((one) => one.on)).toBe(false);
  });

  it("the editor of a section of the library shows its fields the same way on white paper, in dark too", async () => {
    await open({ contentJson: RESOLUTION });
    const inTemplate = (await fields())[1];
    await open({ contentJson: doc(line(text("{{company.uen}}"))), library: { numbered: false } });
    await page.evaluate(() => void (document.documentElement.dataset.theme = "dark"));
    const seen = await page.$eval(".tpl-paper", (one) => [getComputedStyle(one).backgroundColor, getComputedStyle(one.querySelector(".oak-field")!).color]);
    expect((await fields())[0]).toMatchObject({ shown: inTemplate!.shown, ground: inTemplate!.ground });
    await page.evaluate(() => void delete document.documentElement.dataset.theme);
    expect(seen[0]).toBe("rgb(255, 255, 255)");
    expect(seen[1]).toMatch(/^rgb\((\d|[1-3]\d), /);
  });

  it("a section of the library shows its number beside its first line, takes a signature block, and never scrolls sideways", async () => {
    const wording = doc(line(text("ZZ UX TEST HEADING")), line(text("the wording of it")));
    await open({ contentJson: wording, library: { numbered: true, numberStop: true } });
    const numbers = () => page.$$eval(".tpl-paper .tpl-num", (all) => all.map((one) => [one.getAttribute("data-number"), one.textContent]));
    expect(await numbers()).toEqual([["1.", "ZZ UX TEST HEADING"]]);
    await open({ contentJson: wording, library: { numbered: true, numberStop: false, heading: "ZZ UX TEST ABOVE" } });
    expect(await numbers()).toEqual([["1", "ZZ UX TEST ABOVE"]]);
    await open({ contentJson: wording, library: { numbered: false } });
    expect(await numbers()).toEqual([]);
    await page.click(".tpl-toolbar-wrap > [aria-expanded]");
    await page.waitForSelector(".tpl-toolbar-more");
    try {
      for (const width of [390, 820, 1101, 1440]) {
        await page.setViewport({ width, height: 900 });
        const wide = await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, ...[...document.querySelectorAll(".tpl-toolbar, .tpl-side")].map((one) => one.scrollWidth - one.clientWidth)]);
        expect(Math.max(...wide), "at " + width).toBeLessThanOrEqual(1);
      }
    } finally {
      await page.setViewport({ width: 1440, height: 1000 });
    }
    await page.click('.tpl-toolbar-more [aria-label="Signature block"]');
    await settle();
    expect(await page.evaluate(() => JSON.stringify((window as unknown as { typed: unknown }).typed))).toContain('"oakSignature"');
  });

  it("what belongs together in the toolbar stays on one row at any width, and no line stands alone at the end of a row", async () => {
    await open({ contentJson: RESOLUTION });
    await page.click(".tpl-paper .oak-field");
    try {
      await fc.assert(
        fc.asyncProperty(fc.integer({ min: 610, max: 2200 }), async (width) => {
          await page.setViewport({ width, height: 1000 });
          const seen = await page.$eval(".tpl-toolbar", (bar) => ({
            lines: bar.querySelectorAll(".tpl-sep").length,
            room: bar.clientWidth - 20,
            groups: [...bar.children].map((group) => ({ wide: [...group.children].reduce((sum, one) => sum + one.getBoundingClientRect().width + 6, -6), rows: new Set([...group.children].map((one) => Math.round((one.getBoundingClientRect().top + one.getBoundingClientRect().bottom) / 2))).size })),
          }));
          expect(seen.lines).toBe(0);
          expect(seen.groups).toHaveLength(6);
          for (const { wide, rows } of seen.groups) if (wide <= seen.room - 1) expect(rows).toBe(1);
        }),
        { numRuns: 25 },
      );
    } finally {
      await page.setViewport({ width: 1440, height: 1000 });
    }
  });

  // How high each paragraph is and where its last word ends, in the editor or, in a frame beside it, on the made page at this width.
  const shapes = (width?: number) =>
    page.evaluate((made) => {
      const top = made ? document.querySelector<HTMLIFrameElement>("#made")!.contentDocument! : document;
      if (made) top.querySelector<HTMLElement>("main")!.style.width = made + "px";
      return [...top.querySelectorAll(made ? "main p" : ".tpl-paper .ProseMirror p")].map((block) => {
        const box = block.getBoundingClientRect();
        const range = top.createRange();
        const walk = top.createTreeWalker(block, NodeFilter.SHOW_TEXT);
        while (walk.nextNode()) range.selectNodeContents(walk.currentNode);
        const end = [...range.getClientRects()].at(-1)!.right;
        return [Math.round(box.height), Math.round(end - box.left)];
      });
    }, width);
  // Puts a made page beside the editor, in the same letters.
  const showMade = (html: string) =>
    page.evaluate(
      async (code) => {
        document.querySelector("#made")?.remove();
        const frame = Object.assign(document.createElement("iframe"), { id: "made", width: "1200", height: "900" });
        document.body.append(frame);
        const inside = frame.contentDocument!;
        inside.open();
        inside.write(code);
        inside.close();
        const faces = [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules]).filter((rule) => rule instanceof CSSFontFaceRule).map((rule) => rule.cssText);
        inside.head.append(Object.assign(inside.createElement("style"), { textContent: "*{font-kerning:none}i{font-style:normal}" + faces.join("") }));
        inside.body.getBoundingClientRect();
        await inside.fonts.ready;
        await new Promise((done) => setTimeout(done, 30));
      },
      html,
    );

  // Whether the letters before each field look the same with its ground and edge as without, in the editor or in the made page beside it.
  const lettersBefore = async (selector: string, made: boolean) => {
    const boxes = await page.evaluate(
      (which, inFrame) => {
        const frame = document.querySelector<HTMLIFrameElement>("#made");
        const [dx, dy] = inFrame ? [frame!.getBoundingClientRect().left + frame!.clientLeft, frame!.getBoundingClientRect().top + frame!.clientTop] : [0, 0];
        return [...(inFrame ? frame!.contentDocument! : document).querySelectorAll(which)].map((one) => {
          const { left, top, height } = one.getBoundingClientRect();
          const start = one.closest("p")!.getBoundingClientRect().left;
          return { x: start + dx + scrollX, y: top + dy + scrollY - 2, width: Math.floor(left + dx) - (start + dx), height: height + 4 };
        });
      },
      selector,
      made,
    );
    const shots = () => Promise.all(boxes.map((clip) => page.screenshot({ clip, encoding: "base64" })));
    const plain = (on: boolean) =>
      page.evaluate((which, inFrame, off) => {
        const top = inFrame ? document.querySelector<HTMLIFrameElement>("#made")!.contentDocument! : document;
        top.querySelector("#plain")?.remove();
        if (off) top.head.append(Object.assign(top.createElement("style"), { id: "plain", textContent: which + "{background:none!important;box-shadow:none!important;outline:none!important}" }));
      }, selector, made, on);
    const drawn = await shots();
    await plain(true);
    const bare = await shots();
    await plain(false);
    expect(boxes.length).toBeGreaterThan(0);
    expect(boxes.every(({ width }) => width > 3)).toBe(true);
    return drawn.map((shot, at) => shot === bare[at]);
  };

  it("neither the green nor the edge of a field covers a letter beside it, in the editor and in a preview", async () => {
    const close = doc(...["S$", "W/", "(", "of", "R&D"].map((before) => line(text(before + "{{agreedPrice}}), agreed", { type: "bold" }))));
    await open({ contentJson: close });
    const still = await page.addStyleTag({ content: "*{caret-color:transparent!important;transition:none!important}" });
    expect(await lettersBefore(".tpl-paper .oak-field", false)).toEqual([true, true, true, true, true]);
    for (let at = 0; at < 5; at += 1) {
      await (await page.$$(".tpl-paper .oak-field"))[at]!.click();
      await settle();
      expect(await lettersBefore(".tpl-paper .oak-field-on", false)).toEqual([true]);
    }
    // To the right the edge stays inside the field too.
    expect(await page.$eval(".tpl-paper .oak-field-on", (one) => [getComputedStyle(one).outlineStyle, parseFloat(getComputedStyle(one).outlineWidth) + parseFloat(getComputedStyle(one).outlineOffset)])).toEqual(["solid", 0]);
    await showMade(renderTemplateHtml({ contentJson: close, data: {}, partials: [], namesBlanks: true }));
    expect(await lettersBefore("main span[style*=DCFCE7]", true)).toEqual([true, true, true, true, true]);
    await page.evaluate((style) => (document.querySelector("#made")!.remove(), (style as Element).remove()), still);
  });

  it("the role under a signature that is a field is green and has its name", async () => {
    await open({ contentJson: doc(line(text("ZZ")), { type: "oakSignature", attrs: { role: "{{signerRole}}", fields: ["signature", "name"], purpose: null } }) });
    const seen = await page.$$eval(".tpl-paper .tpl-sign > span", (all) => all.filter((one) => getComputedStyle(one).backgroundColor === "rgb(220, 252, 231)").map((one) => one.textContent));
    expect(seen).toEqual([fieldPlaceholder("signerRole", null)]);
  });

  it("the words of the workspace's margins fit their box at 1440 px", async () => {
    await setRoom("1211px");
    await open({ contentJson: RESOLUTION, isNew: true, margins: { top: 25.4, right: 19.5, bottom: 25.4, left: 19.5 } });
    const [shown, needs, room] = await page.evaluate(() => {
      const box = [...document.querySelectorAll("select")].find((one) => one.selectedOptions[0]!.text.startsWith("Workspace"))!;
      const { font, paddingLeft, paddingRight } = getComputedStyle(box);
      const pen = document.createElement("canvas").getContext("2d")!;
      pen.font = font;
      return [box.selectedOptions[0]!.text, pen.measureText(box.selectedOptions[0]!.text).width, box.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight) - 24] as const;
    });
    expect(shown).toBe("Workspace (25.4, 19.5, 25.4, 19.5 mm)");
    expect(needs).toBeLessThan(room);
    await open({ contentJson: RESOLUTION, isNew: true, margins: { top: 25, right: 25, bottom: 25, left: 25 } });
    expect(await page.$$eval("select", (all) => all.map((one) => one.selectedOptions[0]!.text))).toContain("Workspace (25 mm)");
    await setRoom("");
  });

  it("lines break where they do in the made document when each value is as long as its label, for any text, font, page size and margins", async () => {
    // One date in three looks is three keys here, because the made page gets one value for each.
    const LOOKS: Record<string, string | null> = { zzVenue: null, meetingPlace: null, agreedPrice: null, chairmanOfTheMeeting: null, resolutionDate: "d", meetingDate: "MMMM", signingDate: "yyyy" };
    const KEYS = Object.keys(LOOKS);
    const word = fc.constantFrom("the", "company", "hereby", "resolves", "a", "of", "consideration", "under", "ZZ", "and");
    const glue = fc.constantFrom(["", ""], ["(", ")"], ["", ","], ["", "."], ["", "th"], ["“", "”"], ["", "-year"]);
    const bold = fc.boolean();
    const piece = fc.oneof(
      { weight: 3, arbitrary: fc.tuple(word, bold).map(([one, strong]) => ({ words: one, strong, date: null as string | null })) },
      { weight: 1, arbitrary: fc.tuple(fc.constantFrom(...KEYS), glue, bold).map(([key, [before, after], strong]) => ({ words: before + "{{" + key + "}}" + after, strong, date: LOOKS[key]! })) },
    );
    const height = fc.constantFrom(null, { kind: "exact", value: 13 }, { kind: "times", value: 1.4 });
    const paragraph = fc.tuple(fc.array(piece, { minLength: 25, maxLength: 60 }), height).map(([all, own]): TiptapNode => ({
      ...line(...all.map(({ words, strong, date }, at) => text(at < all.length - 1 ? words + " " : words, ...(strong ? [{ type: "bold" }] : []), ...(date ? [prints(date)] : [])))),
      attrs: { textAlign: null, ...(own ? { look: { line: own } } : {}) },
    }));
    const margin = fc.integer({ min: 12, max: 35 });
    // Letters that stand against a field are not drawn closer to it, as they are to a value: less than a pixel each. Without that on both pages all else must be the same.
    const plain = await page.addStyleTag({ content: ".tpl-paper *{font-kerning:none!important}" });
    let compared = 0;
    await fc.assert(
      fc.asyncProperty(fc.array(paragraph, { minLength: 3, maxLength: 5 }), fc.constantFrom(...FONT_KEYS), fc.constantFrom(9, 10, 11, 12.5), fc.constantFrom("A4", "LETTER"), margin, margin, fc.constantFrom("1211px", "1130px", ""), async (content, font, sizePt, pageSize, left, right, room) => {
        // Beside the sections A4 needs 1124 px and Letter 1146.
        if (pageSize === "LETTER" && room === "1130px") return;
        await setRoom(room);
        const contentJson: TiptapNode = { type: "doc", attrs: { page: { ...PAGE, font, sizePt }, letter: "now" }, content };
        await open({ contentJson, pageSize, margins: { top: 25, right, bottom: 25, left } });
        const data = Object.fromEntries(KEYS.map((key) => [key, "<<" + key + ">>"]));
        const label = (html: string) => KEYS.reduce((all, key) => all.replaceAll("&lt;&lt;" + key + "&gt;&gt;", "<i>" + fieldPlaceholder(key, { date: LOOKS[key]!, letterCase: null, paragraphs: false }) + "</i>"), html);
        const width = await page.$eval(".tpl-paper .ProseMirror", (el) => el.getBoundingClientRect().width);
        expect(Math.abs(width - (((pageSize === "LETTER" ? 215.9 : 210) - left - right) * 96) / 25.4)).toBeLessThan(0.5);
        await showMade(label(renderTemplateHtml({ contentJson, data, partials: [] })));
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
    await page.evaluate((style) => (document.querySelector("#made")!.remove(), (style as Element).remove()), plain);
    await setRoom("");
  }, 120_000);

  it("on a screen too narrow for the paper beside the sections, the paper gets smaller and nothing is wider than the page", async () => {
    await open({ contentJson: RESOLUTION, pageSize: "LETTER" });
    for (const width of [900, 1000, 1140]) {
      await setRoom(width + "px");
      const [side, paper, right] = await page.evaluate(() => {
        const [one, two] = [".tpl-side", ".tpl-paper"].map((name) => document.querySelector(name)!.getBoundingClientRect());
        return [one!.width, two!.width, two!.right];
      });
      expect(side).toBeCloseTo(300, 0);
      expect(paper).toBeCloseTo(width - 330, 0);
      expect(right).toBeLessThanOrEqual(width + 0.5);
    }
    await setRoom("");
  });

  const DETAILS = ".tpl-fold-btn";
  const card = () => page.evaluate((button) => ({ open: document.querySelector(button)!.getAttribute("aria-expanded"), name: document.querySelector("input[name=name]")!.checkVisibility(), line: document.querySelector(".tpl-fold .s")!.textContent }), DETAILS);

  it("Details is one line for a template that is there, opens by keyboard, and stays as each person left it", async () => {
    await reload();
    await open({ contentJson: RESOLUTION });
    expect(await card()).toEqual({ open: "false", name: false, line: "ZZ UX TEST letter · Letter · A4 · Arial 10 pt" });
    await page.focus(DETAILS);
    await page.keyboard.press("Enter");
    await settle();
    expect(await card()).toMatchObject({ open: "true", name: true });
    await reload();
    await open({ contentJson: RESOLUTION });
    expect(await card()).toMatchObject({ open: "true" });
    await open({ contentJson: RESOLUTION, userId: "zz-other" });
    expect(await card()).toMatchObject({ open: "false" });
    await open({ contentJson: doc(line()), isNew: true, userId: "zz-other" });
    expect(await card()).toMatchObject({ open: "true", name: true });
  });

  it("folded Details are saved too, say what was changed, and open on a refused field with the keyboard in it", async () => {
    await open({ contentJson: RESOLUTION, userId: "zz-third" });
    await page.click(DETAILS);
    await page.type("input[name=name]", " B");
    await page.select("select[name=pageSize]", "LETTER");
    await page.click(DETAILS);
    await settle();
    expect((await card()).line).toBe("ZZ UX TEST letter B · Letter · Letter · Arial 10 pt");
    await page.evaluate(() => void ((window as unknown as { refuse: unknown }).refuse = { error: "Check the form.", fieldErrors: { name: ["ZZ This name is taken."] } }));
    const save = async () => {
      await page.click("button[form=template-form]");
      await settle();
    };
    await save();
    expect(await page.evaluate(() => (window as unknown as { sent: Record<string, string>[] }).sent.at(-1))).toMatchObject({ name: "ZZ UX TEST letter B", pageSize: "LETTER", category: "LETTER" });
    expect(await card()).toMatchObject({ open: "true", name: true });
    expect(await page.evaluate(() => document.activeElement?.getAttribute("name"))).toBe("name");
    // Folded again over the same refusal, the next one opens it again.
    await page.click(DETAILS);
    await save();
    expect(await card()).toMatchObject({ open: "true" });
  });
});

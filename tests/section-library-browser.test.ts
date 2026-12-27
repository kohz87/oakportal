import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "./helpers/show-screen-code";

const LONG = "ZZ UX TEST Authority to open, operate and close bank accounts and to give the bank instructions by telephone, email or any other electronic means, for the company and every one of its subsidiaries END";
const CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
  import { PathnameContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
  import { ToastProvider } from "@/components/ui/Toast";
  import { DocumentFontsProvider } from "@/components/editor/DocumentFontsProvider";
  import { SectionEditor } from "@/app/(staff)/setup/sections/[id]/_components/SectionEditor";
  import { WordSectionView } from "@/app/(staff)/setup/sections/[id]/_components/WordSectionView";
  import { SectionsTable } from "@/app/(staff)/setup/sections/_components/SectionsTable";
  let root;
  window.sent = [];
  const show = (screen) => {
    root?.unmount();
    root = createRoot(document.getElementById("app"));
    root.render(<AppRouterContext.Provider value={{ push() {}, refresh() {}, prefetch() {} }}><PathnameContext.Provider value="/setup/sections"><SearchParamsContext.Provider value={new URLSearchParams()}><ToastProvider><DocumentFontsProvider fonts={["arial"]}>{screen}</DocumentFontsProvider></ToastProvider></SearchParamsContext.Provider></PathnameContext.Provider></AppRouterContext.Provider>);
  };
  const settings = { use: "on", numbered: false, numberStop: false, pageBreakBefore: false, repeat: null, posts: null };
  const wording = JSON.stringify({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ UX TEST wording" }] }] });
  const users = (links) => ({ count: links, templates: Array.from({ length: links }, (_, n) => ({ id: "t" + n, name: "ZZ UX TEST template " + n })), serviceCount: 0, services: [] });
  window.showWord = ({ label, links = 0 }) =>
    show(<WordSectionView id="zz" title={label} version={2} loaded={{ name: "zz", label, category: "RESOLUTION", description: "", header: label, settings: { ...settings, numbered: true, numberStop: true }, contentJson: "" }} html={"<p>ZZ word wording</p><table><tbody><tr><td>ZZ work</td><td>ZZ when</td></tr></tbody></table>"}
      users={users(links)} convert={<button type="button" className="btn primary">Convert</button>} />);
  window.showUnread = ({ label, problem }) =>
    show(<WordSectionView id="zz" title={label} version={2} loaded={{ name: "zz", label, category: "RESOLUTION", description: "", header: null, settings, contentJson: "" }} html={null} problem={problem} users={users(0)} convert={null} />);
  const signed = JSON.stringify({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ UX TEST wording" }] }, { type: "oakSignature", attrs: { role: "Director", fields: ["signature", "name"] } }] });
  window.showSection = ({ label, links = 0, oldText = null, word = null, canUpdate = true, header = null }) =>
    show(<SectionEditor id="zz" title={label} loaded={{ name: "zz", label, category: "OTHER", description: "ZZ about", header, settings, contentJson: oldText !== null ? "" : canUpdate ? wording : signed }} oldText={oldText} word={word && { problem: word, tryAgain: false, convert: null }} hasDraft={false} version={1} draftSavedAt={null}
      users={users(links)} sections={[]} canUpdate={canUpdate} preview={null} />);
  window.showList = (label) => show(<section className="card tpl-lib-list tick-list"><SectionsTable canCreate canDelete rows={[{ id: "s1", label, kind: "resolution", use: "on", users: null, isWord: true }]} /></section>);
`;
const ACTION = `export const saveSectionAction = async (input) => { window.sent.push(input); return { ok: true, seen: { version: 2, draftSavedAt: null } }; }; export const createSectionAction = async () => ({}); export const discardSectionDraftAction = async () => ({}); export const getClauseWordingAction = async () => ({}); export const checkBinMoveAction = async () => ({}); export const moveToBinAction = async () => ({}); export const undoBinGroupAction = async () => ({});`;

// The two pages of the section library in a real Chrome: skipped when Chrome is not installed. No server and no network.
describe.skipIf(!existsSync(chromePath()))("the section library in Chrome", () => {
  let browser: Browser;
  let page: Page;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844 });
    await (await showScreenCode(page, { code: CODE, action: () => ACTION, address: "/setup/sections/zz" }))();
  }, 60_000);
  afterAll(() => browser?.close());

  const show = async (name: "showSection" | "showWord" | "showUnread" | "showList", value: unknown, wait: string) => {
    await page.evaluate((to, json) => (window as unknown as Record<string, (value: unknown) => void>)[to]!(JSON.parse(json)), name, JSON.stringify(value));
    await page.waitForSelector(wait, { timeout: 5000 });
    await page.evaluate(() => new Promise((done) => setTimeout(done, 100)));
  };
  // How much of a text is hidden inside its own box, down and across, and whether the page is wider than the screen.
  const hidden = (selector: string) => page.$eval(selector, (one) => [one.scrollHeight - one.clientHeight, one.scrollWidth - one.clientWidth, document.documentElement.scrollWidth - innerWidth].map((px) => Math.max(0, px - 1)));
  // An element in the line of the text has no box of its own to hide anything in.
  const isCut = (selector: string) => page.$eval(selector, (one) => getComputedStyle(one).display !== "inline" && one.scrollHeight > one.clientHeight + 1);

  it("shows a long name whole in the list, over the page and in its box", async () => {
    for (const width of [390, 1440]) {
      await page.setViewport({ width, height: 844 });
      await show("showList", LONG, ".tpl-lib-list td");
      expect(await isCut('.tpl-lib-list td[data-l="Section"] a, .tpl-lib-list td[data-l="Section"] b'), "list at " + width).toBe(false);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
      await show("showSection", { label: LONG }, ".tpl-lib .ProseMirror");
      expect(await isCut(".head h1"), "title at " + width).toBe(false);
      expect(await hidden(".tpl-lib-card :is(input, textarea)"), "box at " + width).toEqual([0, 0, 0]);
    }
  });

  it("on a phone the tick box stands before the name and the … after it, on the name's own line", async () => {
    await page.setViewport({ width: 390, height: 844 });
    await show("showList", "ZZ UX TEST Bank", ".tpl-lib-list td");
    const [tick, name, more, kind] = await page.evaluate(() => ['[data-l="Select"] input', '[data-l="Section"] b', "td.act button", '[data-l="Kind"]'].map((one) => document.querySelector(".tpl-lib-list tbody " + one)!.getBoundingClientRect().toJSON() as DOMRect));
    const middle = (one: DOMRect | undefined) => one!.top + one!.height / 2;
    expect(tick!.right).toBeLessThan(name!.left);
    expect(name!.right).toBeLessThan(more!.left);
    expect(Math.abs(middle(tick) - middle(name))).toBeLessThanOrEqual(4);
    expect(Math.abs(middle(more) - middle(name))).toBeLessThanOrEqual(4);
    expect(kind!.top).toBeGreaterThanOrEqual(name!.bottom - 1);
    expect(kind!.left).toBe(name!.left);
  });

  it("the box for the name stays one line of text", async () => {
    await show("showSection", { label: "ZZ UX TEST" }, ".tpl-lib .ProseMirror");
    const box = ".tpl-lib-card textarea";
    expect(await page.$eval(box, (one) => one.clientHeight)).toBeLessThanOrEqual(46);
    await page.click(box);
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("two");
    expect(await page.$eval(box, (one) => (one as HTMLTextAreaElement).value)).toBe("ZZ UX TEST two");
  });

  it("on a small screen a long Used in stands under the wording, beside it on a wide one", async () => {
    const tops = () => page.evaluate(() => [".tpl-lib-card", ".tpl-paper", ".tpl-lib-links"].map((one) => document.querySelector(one)!.getBoundingClientRect().top));
    for (const width of [390, 820]) {
      await page.setViewport({ width, height: 844 });
      await show("showSection", { label: "ZZ UX TEST", links: 12 }, ".tpl-lib .ProseMirror");
      const [settings, paper, used] = await tops();
      expect(settings!).toBeLessThan(paper!);
      expect(paper!, "at " + width).toBeLessThan(used!);
    }
    await page.setViewport({ width: 1440, height: 900 });
    const [, paper, used] = await tops();
    expect(used! - paper!).toBeLessThan(844);
    expect(await page.evaluate(() => document.querySelector(".tpl-lib-links")!.getBoundingClientRect().right <= document.querySelector(".tpl-paper")!.getBoundingClientRect().left)).toBe(true);
  });

  it("a Word section shows its heading, its words and Convert at the foot, and one that can't be converted says what to do over the editor", async () => {
    for (const width of [390, 1440]) {
      await page.setViewport({ width, height: 844 });
      await show("showWord", { label: LONG, links: 12 }, ".tpl-lib .tpl-paper");
      expect(await isCut(".head h1"), "title at " + width).toBe(false);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), "at " + width).toBeLessThanOrEqual(1);
      // A long address in one column doesn't break the short words of the other.
      const lines = await page.evaluate(() => {
        const [first, second] = document.querySelectorAll(".tpl-paper td");
        second!.textContent = "zz.person.with.a.long.name.indeed.and.more@subsidiary.of.the.group.example.test";
        const words = document.createRange();
        words.selectNodeContents(first!);
        const count = words.getClientRects().length;
        second!.textContent = "ZZ when";
        return count;
      });
      expect(lines).toBe(1);
      // A few words stand on a short sheet, not on a whole empty page.
      expect(await page.$eval(".tpl-paper", (one) => one.getBoundingClientRect().height)).toBeLessThan(520);
      expect(await page.$eval(".tpl-paper", (one) => [one.querySelector(".tpl-num")!.getAttribute("data-number"), one.textContent])).toEqual(["1.", LONG + "ZZ word wordingZZ workZZ when"]);
      const foot = await page.$eval(".tpl-lib-save button", (one) => one.getBoundingClientRect().toJSON() as DOMRect);
      expect(foot.top).toBeGreaterThan(600);
      expect(foot.bottom).toBeLessThanOrEqual(844);
      expect(await page.$$(".tpl-lib :is(input, select, textarea, [contenteditable=true])")).toHaveLength(0);

      await show("showSection", { label: "ZZ UX TEST", word: "Its Word file cannot be read." }, ".tpl-lib .ProseMirror");
      const [note, sheet] = await page.evaluate(() => [".tpl-word-note", ".tpl-lib"].map((one) => document.querySelector(one)!.getBoundingClientRect()).map(({ top, bottom }) => ({ top, bottom })));
      expect(await page.$eval(".tpl-word-note", (one) => one.textContent)).toMatch(/Its Word file cannot be read\..*Write the wording again below, then publish it/);
      expect(sheet!.top - note!.bottom, "room under the card at " + width).toBeGreaterThanOrEqual(12);
      expect(await page.$eval(".tpl-status", (one) => one.textContent)).toContain("Still a Word file");
    }
  });

  it("somebody who may only look reads the section: no toolbar, no box, no switch, and nothing to press that changes it", async () => {
    for (const width of [390, 1440]) {
      await page.setViewport({ width, height: 844 });
      await show("showSection", { label: LONG, links: 2, canUpdate: false, header: "ZZ HEADING" }, ".tpl-lib .ProseMirror");
      expect(await page.$$eval(".tpl-toolbar, .tpl-lib :is(input, select, textarea, button), .tpl-lib [contenteditable=true], .tpl-save-row", (all) => all.length), "at " + width).toBe(0);
      expect(await page.$eval(".tpl-paper", (one) => one.textContent)).toContain("ZZ HEADING");
      expect(await page.$eval(".tpl-lib-card", (one) => one.textContent)).toMatch(/Kind.*Starts as.*On/);
      // A signature block is chosen as one piece; that opens no settings here.
      await page.click(".ProseMirror > :last-child");
      expect(await page.$$(".tpl-lib :is(input, select, textarea, button)")).toHaveLength(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    }
    await page.click('[aria-label="More for this section"]');
    await (await page.waitForSelector("::-p-xpath(//button[normalize-space(.)='Details'])"))!.click();
    expect(await page.$eval("dialog[open], [role=dialog]", (one) => [one.querySelectorAll("input, textarea").length, one.textContent])).toEqual([0, expect.stringContaining("ZZ about")]);
  });

  it("while its Word file can't be read just now the page says so in the place of the wording, and offers nothing", async () => {
    await show("showUnread", { label: "ZZ UX TEST", problem: "ZZ couldn't be read just now. Try again in a moment." }, ".tpl-lib .tpl-paper");
    expect(await page.$eval(".tpl-paper", (one) => one.textContent)).toBe("ZZ couldn't be read just now. Try again in a moment.");
    expect(await page.$$(".tpl-lib :is(input, select, textarea, button, [contenteditable=true]), .tpl-save-row")).toHaveLength(0);
  });

  it("a section kept only as HTML opens with its words, unchanged, and can be published as it is", async () => {
    await show("showSection", { label: "ZZ UX TEST", oldText: "<p>ZZ imported <strong>words</strong> for {{company.name}}</p><ul><li>ZZ point</li></ul>" }, ".tpl-lib .ProseMirror");
    expect(await page.$eval(".tpl-paper", (one) => one.textContent)).toMatch(/ZZ imported words for .*ZZ point/);
    expect(await page.$eval(".tpl-status", (one) => one.textContent)).toContain("Older text");
    const buttons = () => page.$$eval(".tpl-save-row > button", (all) => all.map((one) => [one.textContent, (one as HTMLButtonElement).disabled]));
    // Nothing was typed: no draft to save and nothing to lose.
    expect(await buttons()).toEqual([["Publish", false]]);
    await page.click(".tpl-save-row > button");
    const [sent] = (await page.evaluate(() => (window as unknown as { sent: unknown }).sent)) as { intent: string; values: { contentJson: string } }[];
    expect(sent!.intent).toBe("publish");
    // Undo has at most the empty line the editor adds after a list to take back, never the words.
    await page.click(".ProseMirror");
    for (let n = 0; n < 3; n++) { await page.keyboard.down("Control"); await page.keyboard.press("z"); await page.keyboard.up("Control"); }
    expect(await page.$eval(".ProseMirror", (one) => one.textContent)).toMatch(/ZZ imported words for .*ZZ point/);
    expect(sent!.values.contentJson).toMatch(/ZZ imported .*"bold".*company\.name.*bulletList.*ZZ point/);
  });
});

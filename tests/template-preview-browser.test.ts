import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import type { SectionDecision } from "@/lib/templates/sections/decide-sections";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { openTemplateScreen, type TemplateScreenProps } from "./helpers/open-template-screen";

const line = (words: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text: words }] });
const section = (id: string, title: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, title, "on"), ...attrs }, content });
const rule = { field: "nominee", op: "equals", value: "Yes" } as const;
const DOC: TiptapNode = { type: "doc", attrs: { fields: [{ key: "nominee", label: "Stands in for", type: "boolean" }] }, content: [section("a", "Opening", { use: "required" }, line("ZZ opening")), section("b", "Nominee", { use: "off", rule }, line("ZZ {{nominee}}")), section("c", "Bank", {}, line("ZZ bank"))] };
type Sent = { action: string; method: string; contentJson: string; pageSize: string; ticks: string };

// "Preview PDF" on the page of a template in a real Chrome: skipped when Chrome is not installed. No server and no network: what the page would send is kept.
describe.skipIf(!existsSync(chromePath()))("Preview PDF, in Chrome", () => {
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
  beforeEach(() => page.evaluate(() => {
    const kept = { printed: [] as object[], tabs: [] as string[], refusal: null as string | null, blocked: false };
    Object.assign(window, kept, { decisions: undefined });
    const now = window as unknown as typeof kept;
    window.fetch = async (action, { method, body } = {}) => {
      now.printed.push({ action, method, ...Object.fromEntries(new URLSearchParams(String(body))) });
      return now.refusal === null ? new Response(null, { status: 201, headers: { Location: action + "?made=zz" } }) : new Response(now.refusal, { status: 422, headers: { "Content-Type": "text/plain;charset=UTF-8" } });
    };
    window.open = (url) => (now.tabs.push(String(url)), now.blocked ? null : ({} as Window));
  }));

  const settle = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 60))));
  const press = async (selector: string) => {
    await (await page.waitForSelector(selector, { timeout: 5000 }))!.click();
    await settle();
  };
  const button = (words: string) => press(`::-p-xpath(//button[normalize-space(.)="${words}"])`);
  const printed = async () => (await page.evaluate(() => (window as unknown as { printed: Sent[] }).printed)).at(-1)!;
  const tabs = () => page.evaluate(() => (window as unknown as { tabs: string[] }).tabs);
  const set = (values: object) => page.evaluate((json) => void Object.assign(window, JSON.parse(json)), JSON.stringify(values));
  const stops = () => page.$$eval(".pdf-stop span", (all) => all.map((one) => one.textContent));
  const boxes = () => page.$$eval(".modal input[type=checkbox]", (all) => all.map((one) => [one.checked, one.disabled]));
  const notes = () => page.$eval(".modal", (one) => (one as HTMLElement).innerText);

  // Regression: it printed the last published version, so a new template came out blank and a change was not seen, without a word about it.
  it("prints what is on the screen, also in a template that was never published", async () => {
    await show({ contentJson: { type: "doc", content: [{ type: "paragraph" }] } });
    await button("Add section");
    await button("Write your own");
    await page.type(".modal input", "ZZ Mine");
    await page.type(".modal textarea", "that this is new.");
    await press('::-p-xpath(//div[contains(@class,"modal")]//button[normalize-space(.)="Add section"])');
    await button("Preview PDF");
    expect(await notes()).toContain("as it is on your screen");
    expect(await notes()).toContain("ZZ Mine");
    await button("Open preview");
    const sent = await printed();
    expect([sent.action, sent.method, sent.pageSize]).toEqual(["/setup/templates/zz/preview", "POST", "A4"]);
    // The tab stands at an address of the server, so the PDF has its file name (preview/route.test.ts).
    expect(await tabs()).toEqual(["/setup/templates/zz/preview?made=zz"]);
    expect(sent.contentJson).toContain("that this is new.");
  });

  it("a text without sections is printed at once, on the page it has on the screen", async () => {
    await show({ contentJson: { type: "doc", content: [line("ZZ letter")] }, pageSize: "LETTER" });
    await button("Preview PDF");
    expect(await page.$$eval(".modal", (all) => all.filter((one) => one.checkVisibility()).length)).toBe(0);
    const sent = await printed();
    expect([JSON.parse(sent.contentJson).content[0].content[0].text, sent.pageSize, sent.ticks]).toEqual(["ZZ letter", "LETTER", ""]);
  });

  // Regression: a tab opened with {"error":"The words of the section ..."} in it.
  it("opens no tab when a section can't print where it stands: the reason is under the button, leads to the place, and goes once it is put right", async () => {
    const item: TiptapNode = { type: "bulletList", content: [{ type: "listItem", content: [line("ZZ one")] }, { type: "listItem", content: [line("{{> sign-off}}")] }] };
    await show({ contentJson: { type: "doc", content: [section("a", "Opening", {}, ...Array.from({ length: 50 }, (_, at) => line("ZZ line " + at)), item)] } });
    const places = () => page.$$eval(".head h1, .head button", (all) => all.filter((one) => !one.closest(".pdf-stop")).map((one) => { const { left, top } = one.getBoundingClientRect(); return [Math.round(left), Math.round(top)]; }));
    const before = await places();
    await button("Preview PDF");
    // Nothing moves under the mouse, and the reason has room for its words.
    expect(await places()).toEqual(before);
    expect(await page.$eval(".pdf-stop", (one) => one.getBoundingClientRect().height)).toBeLessThan(40);
    expect(await stops()).toEqual([expect.stringMatching(/section “sign-off” can't print where it stands in “Opening”/)]);
    expect([await tabs(), (await page.evaluate(() => (window as unknown as { printed: Sent[] }).printed)).length]).toEqual([[], 0]);
    const [stop, press] = await page.evaluate(() => [document.querySelector(".pdf-stop"), [...document.querySelectorAll("button")].find((one) => one.textContent === "Preview PDF")].map((one) => one!.getBoundingClientRect().toJSON() as DOMRect));
    expect(stop!.top - press!.bottom).toBeGreaterThanOrEqual(0);
    expect(stop!.top - press!.bottom).toBeLessThan(24);
    for (const [width, height] of process.env.ZZ_SHOT ? [[1440, 900], [1920, 1080], [720, 450]] : []) {
      await page.setViewport({ width: width!, height: height! });
      await settle();
      await page.screenshot({ path: process.env.ZZ_SHOT + "/stop-" + width + ".png" });
      await page.setViewport({ width: 1440, height: 1000 });
    }
    await button("Show the place");
    const seen = await page.$eval(".tpl-token-stray", (one) => { const { top, bottom } = one.getBoundingClientRect(); return { top, bottom, height: window.innerHeight }; });
    expect(seen.top).toBeGreaterThan(0);
    expect(seen.bottom).toBeLessThan(seen.height);
    await page.keyboard.press("Backspace");
    await settle();
    expect(await stops()).toEqual([]);
    expect(await page.$$eval(".tpl-token-stray", (all) => all.length)).toBe(0);
  });

  it("says in the window with the ticks what only the server knows, until the next press, and gives a link when the browser keeps the tab shut", async () => {
    await show({ contentJson: DOC });
    await set({ refusal: "ZZ refused.", blocked: true });
    await button("Preview PDF");
    await button("Open preview");
    expect([await page.$$eval(".modal .pdf-stop span", (all) => all.map((one) => one.textContent)), await tabs()]).toEqual([["ZZ refused."], []]);
    await set({ refusal: null });
    await button("Open preview");
    expect(await stops()).toEqual([]);
    expect(await page.$eval(".modal a[target=_blank]", (one) => (one as HTMLAnchorElement).href)).toMatch(/\/preview\?made=zz$/);
    await set({ refusal: "ZZ refused." });
    await button("Open preview");
    await page.keyboard.press("Escape");
    await settle();
    expect(await stops()).toEqual(["ZZ refused."]);
    await press("::-p-xpath(//p[contains(.,'ZZ bank')])");
    await page.keyboard.type("x");
    await settle();
    // Typing puts nothing right that only the server knows.
    expect(await stops()).toEqual(["ZZ refused."]);
    await button("Preview PDF");
    expect(await stops()).toEqual([]);
  });

  // Regression: a section its rule turns on showed its default (unticked), so turning it off took two clicks.
  it("starts with what the rules give, one click changes it, and what is ticked prints", async () => {
    const byRule: SectionDecision[] = [{ id: "a", on: true, by: "required" }, { id: "b", on: true, by: "rule", askField: null }, { id: "c", on: true, by: "default", askField: null }];
    await show({ contentJson: DOC });
    await page.evaluate((json) => void Object.assign(window, { decisions: JSON.parse(json) }), JSON.stringify(byRule));
    await button("Preview PDF");
    expect(await boxes()).toEqual([[true, true], [true, false], [true, false]]);
    expect(await notes()).toContain("starts as the rule decides");
    await button("Open preview");
    expect((await printed()).ticks).toBe("?on=b&on=c");
    await press(".modal .wiz-pick:nth-of-type(2) input");
    expect(await boxes()).toEqual([[true, true], [false, false], [true, false]]);
    await button("Open preview");
    expect((await printed()).ticks).toBe("?off=b&on=c");
  });

  it("names the field of a rule as the text on the screen does, and says when the sample company has no answer for it", async () => {
    await show({ contentJson: DOC });
    await button("Preview PDF");
    expect(await notes()).toContain("on when Stands in for is Yes");
    expect(await notes()).toContain("The sample company has no answer for Stands in for, so");
  });
});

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
type Sent = { action: string; method: string; target: string; contentJson: string; pageSize: string; ticks: string };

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
    Object.assign(window, { printed: [], decisions: undefined });
    HTMLFormElement.prototype.submit = function (this: HTMLFormElement) {
      (window as unknown as { printed: object[] }).printed.push({ action: this.getAttribute("action"), method: this.method, target: this.target, ...Object.fromEntries(new FormData(this)) });
    };
  }));

  const settle = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 60))));
  const press = async (selector: string) => {
    await (await page.waitForSelector(selector, { timeout: 5000 }))!.click();
    await settle();
  };
  const button = (words: string) => press(`::-p-xpath(//button[normalize-space(.)="${words}"])`);
  const printed = async () => (await page.evaluate(() => (window as unknown as { printed: Sent[] }).printed)).at(-1)!;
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
    expect([sent.action, sent.method, sent.target, sent.pageSize]).toEqual(["/setup/templates/zz/preview", "post", "_blank", "A4"]);
    expect(sent.contentJson).toContain("that this is new.");
  });

  it("a text without sections is printed at once, on the page it has on the screen", async () => {
    await show({ contentJson: { type: "doc", content: [line("ZZ letter")] }, pageSize: "LETTER" });
    await button("Preview PDF");
    expect(await page.$$eval(".modal", (all) => all.filter((one) => one.checkVisibility()).length)).toBe(0);
    const sent = await printed();
    expect([JSON.parse(sent.contentJson).content[0].content[0].text, sent.pageSize, sent.ticks]).toEqual(["ZZ letter", "LETTER", ""]);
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

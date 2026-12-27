import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { FieldDefinition } from "@/lib/templates/own-fields/field-definition-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { LibrarySection } from "@/server/templates/library/list-library-sections";
import { openTemplateScreen, type TemplateScreenProps } from "./helpers/open-template-screen";

const line = (words: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text: words }] });
const section = (id: string, title: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, title, "on"), ...attrs }, content });
const LIBRARY = [{ id: "zz_loan", name: "zz_loan", label: "ZZ Loan", heading: "", about: "", kind: "resolution", version: 1, settings: { use: "on", pageBreakBefore: false, repeat: null, numbered: false, numberStop: true } }] as unknown as LibrarySection[];
const DOC: TiptapNode = { type: "doc", content: [section("one", "Opening", {}, line("ZZ UX TEST pays S$1,200.00 now.")), section("each", "Lenders", { repeat: "directors" }, line("{{director.name}} lends."))] };

// A field made, used, renamed and removed in the page of a template, in a real Chrome: skipped when Chrome is not installed. No server and no network.
describe.skipIf(!existsSync(chromePath()))("fields made in a template, in Chrome", () => {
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

  const settle = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 60))));
  const press = async (selector: string) => {
    await (await page.waitForSelector(selector, { timeout: 5000 }))!.click();
    await settle();
  };
  const button = (words: string) => press(`::-p-xpath(//button[normalize-space(.)="${words}"])`);
  const type = async (label: string, words: string) => {
    await press(`::-p-xpath(//div[contains(@class,'modal')]//label[contains(.,"${label}")]//input)`);
    await page.keyboard.down("Control");
    await page.keyboard.press("a");
    await page.keyboard.up("Control");
    await page.keyboard.type(words);
  };
  const shown = () => page.$$eval(".tpl-paper [data-label]", (all) => all.map((one) => one.getAttribute("data-label")));
  const text = () => page.$eval(".tpl-paper .ProseMirror", (one) => one.textContent ?? "");

  it("selected words become one, which is renamed everywhere at once and removed with a word about where it stands", async () => {
    await show({ contentJson: DOC });
    // The amount, from its S$ on.
    await page.evaluate(() => {
      const words = document.createTreeWalker(document.querySelector(".tpl-paper .ProseMirror p")!, NodeFilter.SHOW_TEXT);
      let node = words.nextNode() as Text;
      while (!node.data.includes("S$1,200.00")) node = words.nextNode() as Text;
      (node.parentElement!.closest(".ProseMirror") as HTMLElement).focus();
      const range = document.createRange();
      range.setStart(node, node.data.indexOf("S$"));
      range.setEnd(node, node.data.indexOf(" now"));
      getSelection()!.removeAllRanges();
      getSelection()!.addRange(range);
    });
    await settle();
    await button("Insert field");
    await button("Make this a field");
    await type("Name", "Sum lent");
    await button("Put it in");
    expect(await text()).toContain("pays S$");
    expect(await text()).toContain("{{sum_lent}}");
    expect(await shown()).toContain("Sum lent");
    await button("Insert field");
    expect(await page.$eval(".tpl-field-row", (one) => one.textContent)).toContain("Sum lent");
    await press('[aria-label="Change Sum lent"]');
    await type("Name", "Amount of the loan");
    await button("Save");
    expect(await shown()).toContain("Amount of the loan");
    expect(await text()).toContain("{{sum_lent}}");
    await button("Insert field");
    await press('[aria-label="Change Amount of the loan"]');
    await button("Remove");
    await button("Remove field");
    expect(await text()).not.toContain("sum_lent");
    await press(".tpl-toolbar [aria-label^=Undo]");
    expect(await shown()).toContain("Amount of the loan");
  });

  it("a section of the library that asks for something else under the same name waits for an answer, and then goes in with a field of its own", async () => {
    const here = { ...DOC, attrs: { fields: [{ key: "sum", label: "Sum", type: "currency" }] }, content: [section("one", "Opening", {}, line("ZZ {{sum}}"))] };
    const words = { zz_loan: { type: "doc", attrs: { fields: [{ key: "sum", label: "Sum", type: "number" }] }, content: [line("ZZ pieces {{sum}}")] } } as unknown as Record<string, TiptapNode>;
    await show({ contentJson: here, sections: LIBRARY, words });
    await page.evaluate((fresh) => void ((window as unknown as { fresh: unknown }).fresh = fresh), words);
    await button("Add section");
    await press("::-p-xpath(//div[contains(@class,'modal')]//label[contains(.,'ZZ Loan')])");
    await press("::-p-xpath(//div[contains(@class,'modal')]//button[normalize-space(.)='Add'])");
    expect(await page.$eval("body", (one) => (one as HTMLElement).innerText)).toContain("Two fields with one name");
    expect(await text()).not.toContain("ZZ pieces");
    await button("Ask both");
    expect(await text()).toContain("ZZ pieces");
    expect(new Set(await shown())).toEqual(new Set(["Sum", "Sum (ZZ Loan)"]));
  });

  // Regression: the first add went in without a word, because the wording that had just come in was not looked at yet; only after Undo was it known.
  it("asks the first time too, when the page had not read the wording of the section before, and again after Undo", async () => {
    const here = { type: "doc", attrs: { fields: [{ key: "sum", label: "Sum", type: "choice", options: ["ZZ one", "ZZ two"] }] }, content: [section("one", "Opening", {}, line("ZZ {{sum}}"))] };
    await show({ contentJson: here, sections: LIBRARY });
    await page.evaluate(() => void Object.assign(window, { fresh: { zz_loan: { type: "doc", attrs: { fields: [{ key: "sum", label: "Sum", type: "text" }] }, content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ pieces {{sum}}" }] }] } } }));
    const add = async () => {
      await button("Add section");
      await press("::-p-xpath(//div[contains(@class,'modal')]//label[contains(.,'ZZ Loan')])");
      await press("::-p-xpath(//div[contains(@class,'modal')]//button[normalize-space(.)='Add'])");
    };
    for (let time = 0; time < 2; time++) {
      await add();
      expect(await seen()).toContain("Two fields with one name");
      expect(await text()).not.toContain("ZZ pieces");
      await button("Ask once");
      expect(await text()).toContain("ZZ pieces");
      await press(".tpl-toolbar [aria-label^=Undo]");
      expect(await text()).not.toContain("ZZ pieces");
    }
  });

  const field = (type: FieldDefinition["type"]): FieldDefinition => ({ key: "sum", label: "Sum lent", type });
  // What the browser puts on the clipboard for all of the text, as Ctrl+C does, and the same pasted at the end of another one.
  const copyAll = () => page.evaluate(() => {
    const text = document.querySelector<HTMLElement>(".tpl-paper .ProseMirror")!;
    text.focus();
    getSelection()!.selectAllChildren(text);
    return new Promise<string>((done) => setTimeout(() => {
      const data = new DataTransfer();
      text.dispatchEvent(new ClipboardEvent("copy", { clipboardData: data, bubbles: true, cancelable: true }));
      done(data.getData("text/html"));
    }, 60));
  });
  const paste = async (html: string, as = "text/html", how: "paste" | "drop" = "paste") => {
    await press(".tpl-paper .ProseMirror p");
    await page.keyboard.press("End");
    await page.evaluate((copied, type, way) => {
      const data = new DataTransfer();
      data.setData(type, copied);
      const last = [...document.querySelectorAll(".tpl-paper .ProseMirror p")].at(-1)!;
      const { left, top } = last.getBoundingClientRect();
      last.dispatchEvent(way === "drop" ? new DragEvent("drop", { dataTransfer: data, clientX: left + 5, clientY: top + 5, bubbles: true, cancelable: true }) : new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
    }, html, as, how);
    await settle();
  };
  const seen = () => page.$eval("body", (one) => (one as HTMLElement).innerText);

  // A section that only follows the library names no field itself, and the page it goes to may not know its wording yet.
  it.each(["paste", "drop"] as const)("asks for a copied section that follows the library too: %s", async (how) => {
    await show({ contentJson: { type: "doc", content: [section("loan", "ZZ Loan", {}, line("{{> zz_loan}}")), section("end", "End", {}, line("ZZ end"))] } });
    const html = await copyAll();
    await show({ contentJson: { type: "doc", attrs: { fields: [field("date")] }, content: [section("two", "Term", {}, line("ZZ from {{sum}}."))] } });
    await page.evaluate(() => void Object.assign(window, { fresh: { zz_loan: { type: "doc", attrs: { fields: [{ key: "sum", label: "Sum lent", type: "currency" }] }, content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ pieces {{sum}}" }] }] } } }));
    await paste(html, "text/html", how);
    expect(await seen()).toContain("Two fields with one name");
    expect(await text()).not.toContain("zz_loan");
    await button("Ask both");
    expect(await text()).toContain("ZZ pieces");
    expect(new Set(await shown())).toEqual(new Set(["Sum lent", "Sum lent (ZZ Loan)"]));
  });

  // Regression: "company.name" was taken for a web address, and the braces printed.
  it.each([["text/plain", "Plain {{director.name}} and {{company.name}} pasted"], ["text/html", '<p>Mail {{<a href="http://company.name">company.name</a>}} and <b>{{company</b>.name}} pasted</p>']])("a field that is pasted as %s is the field, and no link", async (as, copied) => {
    await show({ contentJson: { type: "doc", content: [section("two", "Term", {}, line("ZZ "))] } });
    await paste(copied, as);
    expect(await shown()).toHaveLength(2);
    expect(await page.$$(".tpl-paper .ProseMirror a")).toHaveLength(0);
  });

  it("goes with its words from a template to a section of the library and back, asks when the name is taken, and nothing else on a clipboard makes one", async () => {
    await show({ contentJson: { type: "doc", attrs: { fields: [field("currency")] }, content: [section("one", "Opening", {}, line("ZZ {{sum}} lent."))] } });
    const html = await copyAll();
    await show({ contentJson: { type: "doc", content: [line("ZZ here.")] }, library: { numbered: false } });
    await paste(html);
    expect(await shown()).toEqual(["Sum lent"]);
    const back = await copyAll();
    expect(back).toContain("Sum lent");
    await show({ contentJson: { type: "doc", attrs: { fields: [field("date")] }, content: [section("two", "Term", {}, line("ZZ from {{sum}}."))] } });
    await paste(back);
    expect(await seen()).toContain("Sum lent: Date in this template, Amount in S$ in the words you paste.");
    expect(await text()).not.toContain("lent.");
    await button("Ask both");
    expect(new Set(await shown())).toEqual(new Set(["Sum lent", "Sum lent 2"]));
    // Changed by hand, it counts for nothing, and the words go in as they always did.
    for (const lie of [back.replace(/"type":"currency"|&quot;type&quot;:&quot;currency&quot;/, (type) => type.replace("currency", "script")), back.replaceAll(/data-oak-fields="[^"]*"/g, 'data-oak-fields="[1"')]) {
      expect(lie).not.toBe(back);
      await show({ contentJson: { type: "doc", content: [section("two", "Term", {}, line("ZZ"))] } });
      await paste(lie);
      expect(await shown()).toEqual(["Sum"]);
      expect(await seen()).not.toContain("Two fields");
    }
  });

  it("goes along from a text of several pages into another one, over the ends of their sheets", async () => {
    const many = (from: string) => Array.from({ length: 60 }, (_, at) => line("ZZ " + from + " line " + at + (at % 20 === 10 ? " {{sum}}" : "")));
    await show({ contentJson: { type: "doc", attrs: { fields: [field("currency")] }, content: [section("one", "Opening", {}, ...many("copied"))] } });
    await page.waitForFunction(() => Number(document.querySelector<HTMLElement>(".oak-paper")!.dataset.pages) > 1);
    const html = await copyAll();
    await show({ contentJson: { type: "doc", content: [section("two", "Term", {}, ...many("here").map((one) => line(one.content![0]!.text!.replace("{{sum}}", ""))))] } });
    await page.waitForFunction(() => Number(document.querySelector<HTMLElement>(".oak-paper")!.dataset.pages) > 1);
    const pages = () => page.$eval(".oak-paper", (one) => Number((one as HTMLElement).dataset.pages));
    const before = await pages();
    await paste(html);
    expect(await shown()).toEqual(["Sum lent", "Sum lent", "Sum lent"]);
    // Every line once, in its order, and nothing of the room between the sheets among them.
    const lines = (await page.$$eval(".tpl-paper .ProseMirror p", (all) => all.map((one) => one.textContent))).flatMap((one) => one!.match(/ZZ (?:copied|here) line \d+/g) ?? ["?"]);
    expect(lines.filter((one) => one.includes("copied"))).toEqual(Array.from({ length: 60 }, (_, at) => "ZZ copied line " + at));
    expect(lines).toHaveLength(120);
    await page.waitForFunction((was) => Number(document.querySelector<HTMLElement>(".oak-paper")!.dataset.pages) > was, {}, before);
    await button("Insert field");
    expect(await page.$eval(".tpl-field-row", (one) => one.textContent)).toContain("Sum lent");
  });

  it("has its new name in the list of sections and in a signature block too, also in one of the library", async () => {
    const sign: TiptapNode = { type: "oakSignature", attrs: { role: "For {{sum}}", fields: ["name"], purpose: null, place: null } };
    const words = { zz_loan: { type: "doc", content: [line("ZZ pieces"), sign] } };
    await show({ contentJson: { type: "doc", attrs: { fields: [field("text")] }, content: [section("one", "Opening", { rule: { field: "sum", op: "truthy" } }, line("ZZ {{sum}}"), sign), section("two", "Loan", {}, line("{{> zz_loan}}"))] }, sections: LIBRARY, words });
    const signed = () => page.$$eval(".tpl-paper .tpl-sign [data-field]", (all) => all.map((one) => one.textContent));
    expect(await signed()).toEqual(["Sum lent", "Sum lent"]);
    await button("Insert field");
    await press('[aria-label="Change Sum lent"]');
    await type("Name", "Name of the bank");
    await button("Save");
    expect(await signed()).toEqual(["Name of the bank", "Name of the bank"]);
    expect(await page.$eval(".tpl-side", (one) => (one as HTMLElement).innerText)).toContain("Name of the bank");
    expect(await seen()).not.toContain("Sum lent");
    await press(".tpl-toolbar [aria-label^=Undo]");
    expect(await signed()).toEqual(["Sum lent", "Sum lent"]);
  });

  it("goes in a template that has nothing yet, without a click in the paper first", async () => {
    await show({ contentJson: { type: "doc", content: [{ type: "paragraph" }] } });
    await button("Insert field");
    await button("New field");
    await type("Name", "Sum lent");
    await button("Put it in");
    await page.keyboard.type(" ZZ");
    expect((await text()).replace(/\s/g, " ")).toBe("{{sum_lent}} ZZ");
    expect(await shown()).toEqual(["Sum lent"]);
  });

  it("that stands only in a section of the library says so, and can't be removed, also once it was changed here", async () => {
    const words = { zz_loan: { type: "doc", attrs: { fields: [field("text")] }, content: [line("ZZ {{sum}}")] } } as unknown as Record<string, TiptapNode>;
    await show({ contentJson: { type: "doc", content: [section("two", "Loan", {}, line("{{> zz_loan}}"))] }, sections: LIBRARY, words });
    for (const name of ["Sum lent", "Sum here"]) {
      await button("Insert field");
      await press('[aria-label="Change ' + name + '"]');
      expect(await seen()).toContain("It stands only in a section of the library, so it can't be removed here.");
      expect(await page.$$eval(".modal button", (all) => all.map((one) => one.textContent))).not.toContain("Remove");
      await type("Name", "Sum here");
      await button("Save");
    }
    expect(await shown()).toEqual([]);
    expect(await seen()).toContain("Sum here");
  });

  it.each([[1920, 1080], [1440, 900], [1440, 620], [1000, 800], [700, 700], [390, 844], [390, 480]])("the menu they are in is whole and over the Publish bar at %i by %i, and scrolls only when the window is lower", async (width, height) => {
    await page.setViewport({ width, height });
    await show({ contentJson: { ...DOC, attrs: { fields: [field("text")] } } });
    await press(".tpl-paper .ProseMirror p");
    // The button itself may stand under the bar until somebody scrolls.
    await page.$eval(".tpl-pop-anchor", (one) => one.scrollIntoView({ block: "center" }));
    await button("Insert field");
    const measure = () => page.$eval(".tpl-field-pop", (menu) => {
      const { top, bottom, left, right } = menu.getBoundingClientRect();
      const on = [0.02, 0.25, 0.5, 0.75, 0.98].every((part) => menu.contains(document.elementFromPoint((left + right) / 2, top + 2 + (bottom - top - 4) * part)));
      return { isIn: top >= 0 && bottom <= innerHeight && left >= 0 && right <= innerWidth, on, scrolls: menu.scrollHeight > menu.clientHeight + 1, tooHigh: menu.scrollHeight > innerHeight - 100 };
    });
    for (const group of [null, "Company", "Firm"]) {
      if (group) await button(group);
      const { isIn, on, scrolls, tooHigh } = await measure();
      expect({ group, isIn, on }).toEqual({ group, isIn: true, on: true });
      if (scrolls) expect({ group, tooHigh }).toEqual({ group, tooHigh: true });
    }
  });
});

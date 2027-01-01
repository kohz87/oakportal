import { existsSync, mkdirSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DocumentTab } from "@/components/ui/document-tab-types";
import { chromePath } from "@/lib/pdf/chrome-path";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "./helpers/make-live-example";
import { openLiveScreen } from "./helpers/open-live-screen";

// The editor of a made draft has the look of step 3 of Generate documents, under the tabs of the documents made with it, in a real Chrome without a server. Skipped when Chrome is not
// installed. ZZ_SHOTS=<folder> keeps a picture of each width.
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const TITLE = "ZZ Board Resolution - Appointment of Corporate Secretary";
const LIVE = makeLiveExample(
  { type: "doc", content: [
    { type: "oakSection", attrs: { ...newSectionAttrs("app", "Appointment of secretary", "on"), numbered: true }, content: [line("That {{new.secretary}} be appointed as Secretary of ZZ UX TEST Pte. Ltd.")] },
    { type: "oakSection", attrs: { ...newSectionAttrs("sign", "Signatures", "on"), repeat: "directors" }, content: [line("______________________________"), line("{{director.name}}")] },
  ] },
  { "new.secretary": null, "repeat.directors": ["ZZ Tan Mei", "ZZ Lim Boon"].map((name, at) => ({ key: "officer:" + at, values: { "director.name": name, "director.role": "Director" } })) },
  { specs: [{ key: "new.secretary", label: "New secretary", type: "text", choices: [], source: "stored" }] },
);
const TABS: DocumentTab[] = [{ id: "a", name: TITLE, state: "todo", note: "1 to fill in", count: 1 }, { id: "b", name: "ZZ Auditor Consent to Act", state: "done", note: "Complete" }, { id: "c", name: "ZZ Master Services Agreement", state: "done", note: "Finalised" }];
const shots = process.env.ZZ_SHOTS;

describe.skipIf(!existsSync(chromePath()))("the look of the editor of a made draft, in Chrome", () => {
  let browser: Browser;
  let page: Page;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 1000 });
    const show = await openLiveScreen(page);
    await show({ live: LIVE, made: LIVE, source: null, title: TITLE, tabs: TABS });
  }, 60_000);
  afterAll(() => browser?.close());

  it.each([[1920, 1080], [1440, 1000], [1024, 800], [768, 1000], [720, 450], [390, 800]])("at %i x %i the head, the toolbar and the paper are one card, and nothing runs over sideways", async (width, height) => {
    await page.setViewport({ width, height });
    await new Promise((done) => setTimeout(done, 500));
    if (shots) {
      mkdirSync(shots, { recursive: true });
      await page.screenshot({ path: shots + "/made-editor-" + width + "x" + height + ".png" });
    }
    const at = await page.evaluate(() => {
      const box = (name: string) => { const { left, right, top, bottom } = document.querySelector(name)!.getBoundingClientRect(); return { left, right, top, bottom }; };
      return { title: document.querySelector(".live-head h2")!.textContent, view: box(".live-view"), tabs: box(".doc-tabs"), card: box(".live-page"), head: box(".live-head"), bar: box(".tpl-toolbar"), pane: box(".live-pane"), paper: box(".tpl-paper"), wide: document.documentElement.scrollWidth - innerWidth };
    });
    // On a narrow screen the switch between the paper and the questions stands clear of the tabs.
    if (width < 860) expect(at.view.top - at.tabs.bottom).toBeGreaterThanOrEqual(12);
    expect(at.title).toBe(TITLE);
    expect(at.wide).toBeLessThanOrEqual(0);
    for (const one of [at.head, at.bar, at.pane]) expect([one.left, one.right]).toEqual([at.card.left, at.card.right]);
    expect(at.bar.top).toBeCloseTo(at.head.bottom, 0);
    expect(at.pane.top).toBeCloseTo(at.bar.bottom, 0);
    expect(at.paper.left).toBeGreaterThanOrEqual(at.pane.left);
    expect(at.paper.right).toBeLessThanOrEqual(at.pane.right + 0.5);
  });

  it("whoever signs is switched under their section, with no card of their own", async () => {
    await page.setViewport({ width: 1440, height: 1000 });
    expect(await page.$$eval(".live-side h2", (all) => all.map((one) => one.textContent))).toEqual(["Sections", "Questions"]);
    await page.click('.secs-below [data-person="officer:1"] input');
    await page.waitForFunction(() => !(document.querySelector(".tpl-paper") as HTMLElement).innerText.includes("ZZ Lim Boon"));
  });
});

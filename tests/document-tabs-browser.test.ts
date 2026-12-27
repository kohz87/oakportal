import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "./helpers/show-screen-code";

// The tabs alone, with the app's styles, on a page of their own: names from ordinary to far too long, two of them equal.
const CODE = `
  import "@/styles/index.css";
  import { useState } from "react";
  import { createRoot } from "react-dom/client";
  import { DocumentTabs } from "@/components/ui/DocumentTabs";
  const NAMES = ["ZZ Resolution", "ZZ Consent to act as director and statement of non-disqualification", "ZZ Letter", "ZZ Letter", "ZZ" + "Unbroken".repeat(12)];
  const STATES = [{ state: "done", note: "Complete" }, { state: "todo", note: "12 to fill in", count: 12 }, { state: "none" }];
  function Screen({ count }) {
    const [current, setCurrent] = useState("d0");
    const documents = Array.from({ length: count }, (_, index) => ({ id: "d" + index, name: NAMES[index % NAMES.length], ...STATES[index % 3] }));
    return <><DocumentTabs documents={documents} current={current} panelId="panel" onSelect={setCurrent} /><div className="card doc-panel" id="panel" role="tabpanel" style={{ minHeight: 500 }}>{current}</div></>;
  }
  let root;
  window.show = (count) => { root?.unmount(); root = createRoot(document.getElementById("app")); root.render(<Screen count={count} />); };
`;

describe.skipIf(!existsSync(chromePath()))("Document tabs in Chrome", () => {
  let browser: Browser;
  let page: Page;
  let load: () => Promise<void>;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    load = await showScreenCode(page, { code: CODE, action: () => "", address: "/" });
  }, 60_000);
  afterAll(() => browser?.close());

  const show = async (count: number, width: number, touch = false) => {
    await page.setViewport({ width, height: 800, hasTouch: touch });
    await load();
    await page.evaluate((many) => (window as unknown as { show(count: number): void }).show(many), count);
    await page.waitForSelector("[role=tab]");
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  };
  const chosen = () => page.evaluate(() => ({ tab: document.querySelector("[role=tab][aria-selected=true]")?.id, panel: document.querySelector("#panel")!.textContent, focus: document.activeElement?.id }));

  it.each([390, 600, 768, 1024, 1440, 1920])("at %i px, 1 to 30 documents: nothing runs over, no tab is squeezed, and one line only", async (width) => {
    for (const count of [1, 2, 3, 4, 5, 8, 13, 30]) {
      await show(count, width);
      const found = await page.evaluate(() => {
        const strip = document.querySelector(".doc-tabs")!.getBoundingClientRect();
        const tabs = [...document.querySelectorAll<HTMLElement>(".doc-tabs .doc-tab")].map((one) => one.getBoundingClientRect());
        const more = document.querySelector(".doc-tabs-more")?.textContent;
        return {
          sideways: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
          over: tabs.filter(({ left, right }) => left < strip.left - 1 || right > strip.right + 1).length,
          lapped: tabs.filter(({ left }, index) => index > 0 && left < tabs[index - 1]!.right).length,
          squeezed: tabs.filter((one) => one.width < 71.5).length,
          wide: tabs.filter((one) => one.width > 361).length,
          lines: new Set(tabs.map(({ top }) => Math.round(top))).size,
          all: document.querySelectorAll("[role=tab]").length + Number(more?.replace(/\D/g, "") ?? 0),
        };
      });
      expect({ count, ...found }).toEqual({ count, sideways: 0, over: 0, lapped: 0, squeezed: 0, wide: 0, lines: 1, all: count });
    }
  }, 60_000);

  // Regression, 28 Dec 2026: with four and five documents names were cut, also at 1920 px with free room at the right.
  it("up to five documents say their whole names, on up to three lines, over the whole width; the chosen one of more too", async () => {
    const cut = () => page.evaluate(() => {
      const labels = [...document.querySelectorAll<HTMLElement>(".doc-tab .doc-tab-label")];
      const tabs = [...document.querySelectorAll(".doc-tab")].map((one) => one.getBoundingClientRect());
      return { cut: labels.map((one) => one.scrollHeight > one.clientHeight + 1 || one.scrollWidth > one.clientWidth + 1), free: document.querySelector(".doc-tabs")!.getBoundingClientRect().right - tabs.at(-1)!.right, wide: Math.min(...tabs.map(({ width }) => width)) };
    });
    for (const [width, counts] of [[1080, [2, 3, 4, 5]], [1560, [4, 5]]] as const) {
      for (const count of counts) {
        await show(count, width);
        const seen = await cut();
        expect({ count, cut: seen.cut.slice(0, 4) }).toEqual({ count, cut: Array(Math.min(count, 4)).fill(false) });
        expect(seen.wide >= 359 || seen.free < 2).toBe(true);
      }
    }
    await show(8, 1080);
    await page.keyboard.press("Tab");
    await page.keyboard.press("ArrowRight");
    expect((await chosen()).tab).toBe("doc-tab-d1");
    expect((await cut()).cut[1]).toBe(false);
  }, 60_000);

  it("the arrow keys, Home and End reach every document, with the keyboard on the chosen tab", async () => {
    await show(30, 390);
    await page.focus("[role=tab][aria-selected=true]");
    for (let at = 1; at <= 30; at += 1) {
      await page.keyboard.press("ArrowRight");
      const id = "d" + (at % 30);
      expect(await chosen()).toEqual({ tab: "doc-tab-" + id, panel: id, focus: "doc-tab-" + id });
    }
    await page.keyboard.press("End");
    expect((await chosen()).focus).toBe("doc-tab-d29");
    await page.keyboard.press("Home");
    expect((await chosen()).focus).toBe("doc-tab-d0");
  }, 60_000);

  it.each([["a mouse", false], ["a finger", true]])("every document is reached with %s, those behind +N through its list, which stays on the screen", async (_with, touch) => {
    await show(12, 390, touch);
    const press = async (selector: string) => {
      await page.$eval(selector, (el) => el.scrollIntoView({ block: "nearest" }));
      if (touch) await page.tap(selector);
      else await page.click(selector);
    };
    for (let at = 11; at >= 0; at -= 1) {
      const id = "d" + at;
      if (!(await page.$("#doc-tab-" + id))) {
        await press(".doc-tabs-more > button");
        const box = await page.$eval(".doc-tabs-more .pop", (el) => el.getBoundingClientRect().toJSON() as DOMRect);
        expect([box.left >= 0, box.right <= 390, box.bottom <= 800]).toEqual([true, true, true]);
        const place = await page.evaluate((wanted) => {
          const shown = new Set([...document.querySelectorAll("[role=tab]")].map((one) => one.id));
          return Array.from({ length: 12 }, (_, index) => "d" + index).filter((one) => !shown.has("doc-tab-" + one)).indexOf(wanted) + 1;
        }, id);
        await press(`.doc-tabs-item:nth-child(${place})`);
        expect((await chosen()).focus).toBe("doc-tab-" + id);
      } else await press("#doc-tab-" + id);
      expect(await chosen()).toMatchObject({ tab: "doc-tab-" + id, panel: id });
      expect(await page.$(".doc-tabs-more .pop")).toBeNull();
    }
  }, 60_000);

  it("+N opens and is left with the keyboard too", async () => {
    await show(12, 390);
    await page.focus("[role=tab][aria-selected=true]");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await page.waitForSelector(".doc-tabs-more .pop");
    await page.keyboard.press("Escape");
    expect(await page.$(".doc-tabs-more .pop")).toBeNull();
    await page.keyboard.press("Enter");
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    expect(await chosen()).toEqual({ tab: "doc-tab-d11", panel: "d11", focus: "doc-tab-d11" });
  }, 60_000);
});

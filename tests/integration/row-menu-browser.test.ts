import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "../helpers/show-screen-code";

// The "…" menu of a table row in a real Chrome: skipped when Chrome is not installed. No server and no network.
const CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
  import { PathnameContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
  import { ToastProvider } from "@/components/ui/Toast";
  import { TemplatesTable } from "@/app/(staff)/setup/templates/_components/TemplatesTable";
  const rows = Array.from({ length: 9 }, (_, at) => ({ id: "t" + at, name: "ZZ UX TEST Directors’ resolution for the opening of a bank account " + at, category: "RESOLUTION", isActive: true, version: 3, documents: at, updatedAt: new Date("2026-12-27T04:00:00Z"), wordTemplate: false, wordNeeds: [] }));
  createRoot(document.getElementById("app")).render(<PathnameContext.Provider value="/setup/templates"><SearchParamsContext.Provider value={new URLSearchParams()}><AppRouterContext.Provider value={{ push() {}, replace() {}, refresh() {}, prefetch() {} }}><ToastProvider><TemplatesTable rows={rows} toolbar={null} canCreate canUpdate canDelete /></ToastProvider></AppRouterContext.Provider></SearchParamsContext.Provider></PathnameContext.Provider>);
`;

describe.skipIf(!existsSync(chromePath()))("the menu of a table row in Chrome", () => {
  let browser: Browser;
  let page: Page;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
  }, 60_000);
  afterAll(() => browser?.close());

  // Regression (GJ, S3): on a touch screen the entries are higher, and the last one was cut off by the box that scrolls sideways. Only the page is scrolled here, as a finger does.
  it("is whole on touch too, with six entries, in the last rows of a table that scrolls sideways", async () => {
    const page = await browser.newPage();
    await page.setViewport({ width: 1024, height: 900, hasTouch: true, isMobile: true });
    const load = await showScreenCode(page, { code: CODE, action: (name) => "export const " + name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase()) + " = async () => ({ ok: true });", address: "/setup/templates" });
    await load();
    await page.waitForSelector(".t .colsel button");
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    for (const row of [0, 1, 4, 7, 8]) {
      const seen = await page.evaluate(async (at) => {
        const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
        const scroll = document.querySelector<HTMLElement>(".t-scroll")!;
        const button = document.querySelectorAll<HTMLElement>(".t .colsel > button")[at]!;
        scroll.dataset.over = "";
        button.click();
        await pause(60);
        scroll.dataset.over = "";
        const pop = document.querySelector<HTMLElement>(".t .pop")!;
        const entries = () => [...pop.querySelectorAll<HTMLElement>("a, button")];
        while (entries().length < 6) entries().at(-1)!.after(entries().at(-1)!.cloneNode(true));
        await pause(60);
        const wrong = entries().flatMap((item) => {
          window.scrollBy(0, item.getBoundingClientRect().top - innerHeight / 2);
          const { left, right, top, bottom } = item.getBoundingClientRect();
          return [[left + 4, top + 4], [right - 4, bottom - 4]].filter(([x, y]) => !pop.contains(document.elementFromPoint(x!, y!))).map(() => item.innerText);
        });
        const result = { entries: entries().length, high: entries().every((one) => one.getBoundingClientRect().height >= 44), wrong, hidden: Math.max(0, Math.round(pop.getBoundingClientRect().bottom - scroll.getBoundingClientRect().bottom)), inner: scroll.scrollHeight - scroll.clientHeight, moved: scroll.scrollTop };
        return result;
      }, row);
      expect(seen, "row " + row).toEqual({ entries: 6, high: true, wrong: [], hidden: 0, inner: 0, moved: 0 });
      await load();
      await page.waitForSelector(".t .colsel button");
    }
  }, 60_000);

  // Regression (GI, D): the buttons of the rows below lay over the menu's right side, because every row's action cell is its own layer. box: the table in its plain state, and pinned as when it is wider than its box.
  it("lies over the rows below it, whole, at every width and in every row", async () => {
    const load = await showScreenCode(page, { code: CODE, action: (name) => "export const " + name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase()) + " = async () => ({ ok: true });", address: "/setup/templates" });
    for (const [width, height] of [[1920, 1080], [1440, 900], [1000, 900], [820, 900], [720, 450], [390, 800]] as const) {
      await page.setViewport({ width, height });
      await load();
      await page.waitForSelector(".t .colsel button");
      for (const box of ["plain", "pinned"]) {
        for (const row of [0, 3, 8]) {
          const covered = await page.evaluate(async (at, isPinned) => {
            const scroll = document.querySelector<HTMLElement>(".t-scroll")!;
            const button = document.querySelectorAll<HTMLElement>(".t .colsel > button")[at]!;
            button.click();
            await new Promise((done) => setTimeout(done, 60));
            if (isPinned) scroll.dataset.over = "";
            const pop = document.querySelector<HTMLElement>(".t .pop")!;
            const wrong = [...pop.querySelectorAll<HTMLElement>("a, button")].flatMap((item) => {
              item.scrollIntoView({ block: "center" });
              const { left, right, top, bottom } = item.getBoundingClientRect();
              return [[left + 4, top + 4], [right - 4, top + 4], [left + 4, bottom - 4], [right - 4, bottom - 4]].filter(([x, y]) => !pop.contains(document.elementFromPoint(x!, y!))).map(() => item.innerText);
            });
            if (getComputedStyle(scroll).overflowY !== "visible" && pop.getBoundingClientRect().bottom > scroll.getBoundingClientRect().bottom) wrong.push("cut off below");
            const items = pop.querySelectorAll("a, button").length;
            if (isPinned) delete scroll.dataset.over;
            button.click();
            await new Promise((done) => setTimeout(done, 60));
            return { items: items > 3, wrong };
          }, row, box === "pinned");
          expect(covered, [width, box, "row", row].join(" ")).toEqual({ items: true, wrong: [] });
        }
      }
    }
  }, 90_000);
});

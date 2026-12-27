import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "../helpers/show-screen-code";

// The list of generated documents in a real Chrome: skipped when Chrome is not installed. No server and no network.
const TITLES = ["ZZ UX TEST Directors’ resolution for the opening of a bank account", "ZZ UX TEST Engagement letter for corporate secretarial and accounting services"].map((title) => title + " - ZZ UX TEST Lantern Holdings Pte. Ltd. - 27 Dec 2026");
const CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
  import { ToastProvider } from "@/components/ui/Toast";
  import { GeneratedTable } from "@/app/(staff)/documents/generated/_components/GeneratedTable";
  const rows = ${JSON.stringify(TITLES)}.map((title, at) => ({ id: "g" + at, title, status: at ? "FINALIZED" : "DRAFT", companyName: "ZZ UX TEST Lantern Holdings Pte. Ltd.", templateName: "ZZ Letter", createdByName: "ZZ Marcus Tan", finalizedAt: null, signedAt: null, updatedAt: new Date("2026-12-27T04:00:00Z") }));
  createRoot(document.getElementById("app")).render(<AppRouterContext.Provider value={{ push() {}, replace() {}, refresh() {}, prefetch() {} }}><ToastProvider><GeneratedTable rows={rows} sort={{ baseHref: "/documents/generated", presorted: true }} toolbar={null} statusFilter="all" searchText="" /></ToastProvider></AppRouterContext.Provider>);
`;

describe.skipIf(!existsSync(chromePath()))("the generated documents list in Chrome", () => {
  let browser: Browser;
  let page: Page;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
  }, 60_000);
  afterAll(() => browser?.close());

  // Regression: at 1000 px a long title was cut after three lines, and its date, which tells two documents apart, was gone.
  it("shows the whole title, date and all, at every width, and nothing scrolls sideways", async () => {
    await page.setViewport({ width: 1000, height: 900 });
    const load = await showScreenCode(page, { code: CODE, action: (name) => "export const " + name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase()) + " = async () => ({ ok: true });", address: "/documents/generated" });
    for (const width of [1440, 1200, 1000, 820, 390]) {
      await page.setViewport({ width, height: 900 });
      await load();
      await page.waitForSelector(".name-whole");
      await page.evaluate(() => new Promise((done) => setTimeout(done, 250)));
      const seen = await page.evaluate(() => ({
        cut: [...document.querySelectorAll<HTMLElement>(".name-whole")].filter((name) => {
          const box = name.closest("a")!;
          return name.getBoundingClientRect().bottom > box.getBoundingClientRect().bottom + 1 || box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1;
        }).length,
        sideways: [...document.querySelectorAll<HTMLElement>("html, .t-scroll")].filter((box) => box.scrollWidth > box.clientWidth + 1).length,
        narrow: Math.min(...[...document.querySelectorAll<HTMLElement>(".name-whole")].map((name) => name.closest("td")!.clientWidth)),
      }));
      expect(seen, width + " px").toMatchObject({ cut: 0, sideways: 0 });
      expect(seen.narrow, width + " px").toBeGreaterThan(200);
      if (process.env.ZZ_SHOT) await page.screenshot({ path: process.env.ZZ_SHOT + "/list-" + width + ".png" });
    }
  }, 60_000);
});

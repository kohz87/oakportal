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
  const rows = ${JSON.stringify(TITLES)}.map((title, at) => ({ id: "g" + at, title, status: at ? "FINALIZED" : "DRAFT", companyName: at ? "ZZ UX TEST Lantern Holdings Pte. Ltd." : "ZZ UX TEST Kopi Lane Corporate Secretarial and Accounting Services Holdings Pte. Ltd.", templateName: "ZZ Letter", createdByName: "ZZ Marcus Tan", finalizedAt: null, signedAt: null, updatedAt: new Date("2026-12-27T04:00:00Z") }));
  createRoot(document.getElementById("app")).render(<AppRouterContext.Provider value={{ push() {}, replace() {}, refresh() {}, prefetch() {} }}><ToastProvider><GeneratedTable canCreate rows={rows} sort={{ baseHref: "/documents/generated", presorted: true }} toolbar={null} statusFilter="all" searchText="" /></ToastProvider></AppRouterContext.Provider>);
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
    for (const width of [1920, 1440, 1200, 1000, 820, 720, 390]) {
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
        company: [...document.querySelectorAll<HTMLElement>(".gen-company")].map((name) => {
          const range = document.createRange();
          const broken = [...name.firstChild!.textContent!.matchAll(/\S+/g)].filter(({ 0: word, index }) => (range.setStart(name.firstChild!, index), range.setEnd(name.firstChild!, index + word.length), range.getClientRects().length > 1)).length;
          const box = name.closest("td")!.getBoundingClientRect();
          const own = name.getBoundingClientRect();
          return { text: name.innerText, cut: getComputedStyle(name).textOverflow === "ellipsis" || own.right > box.right + 1 || own.bottom > box.bottom + 1 || name.scrollHeight > name.clientHeight + 1 || name.parentElement!.scrollWidth > name.parentElement!.clientWidth + 1, broken };
        }),
        narrow: Math.min(...[...document.querySelectorAll<HTMLElement>(".name-whole")].map((name) => name.closest("td")!.clientWidth)),
      }));
      expect(seen, width + " px").toMatchObject({ cut: 0, sideways: 0 });
      expect(seen.narrow, width + " px").toBeGreaterThan(200);
      // Regression: the company was cut at 34 characters, so two companies of one group looked the same.
      expect(seen.company, width + " px").toEqual(["ZZ UX TEST Kopi Lane Corporate Secretarial and Accounting Services Holdings", "ZZ UX TEST Lantern Holdings"].map((text) => ({ text, cut: false, broken: 0 })));
      if (process.env.ZZ_SHOT) await page.screenshot({ path: process.env.ZZ_SHOT + "/list-" + width + ".png" });
    }
  }, 60_000);

  // GH12: a saved batch had Discard as its only button, and nothing said what is in it.
  it("opens a batch in its row, with its companies, documents and their states, and has Discard in a menu that is whole", async () => {
    const batchPage = await browser.newPage();
    const documents = ["ZZ UX TEST Directors’ resolution", "ZZ UX TEST Consent to act as director"].map((name, at) => ({ id: "t" + at, name }));
    const draft = { total: 4, more: 0, companies: [{ id: "c1", name: "ZZ UX TEST Lantern Holdings Pte. Ltd.", documents }, { id: "c2", name: "ZZ UX TEST Kite Pte. Ltd.", documents }] };
    const [todo, fresh, done] = [{ kind: "todo", word: "2 to fill in", count: 2 }, { kind: "new", word: "Not opened yet", count: 0 }, { kind: "done", word: "Complete", count: 0 }];
    const answers: Record<string, object> = { "load-draft-documents-action": { ok: true, draft }, "load-draft-states-action": { ok: true, states: { c1: { t0: done, t1: fresh }, c2: { t0: todo, t1: fresh } } } };
    const row = '{ id: "d1", title: "ZZ UX TEST Directors’ resolution and 1 more", status: "DRAFT", step: 3, documentCount: 4, companyName: "2 companies", templateName: "2 templates", createdByName: "ZZ Marcus Tan", finalizedAt: null, signedAt: null, updatedAt: new Date("2026-12-27T04:00:00Z") }';
    const code = CODE.replace("rows={rows}", "rows={[" + row + ", ...rows]}");
    const action = (name: string) => "export const " + name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase()) + " = async () => (" + JSON.stringify(answers[name] ?? { ok: true }) + ");";
    const load = await showScreenCode(batchPage, { code, action, address: "/documents/generated" });
    for (const width of [1920, 1440, 720, 390]) {
      await batchPage.setViewport({ width, height: 900 });
      await load();
      await batchPage.waitForSelector(".name-whole");
      await batchPage.click('.t button.live-link');
      await batchPage.waitForSelector(".gen-batch-companies");
      await batchPage.click('[aria-label^="More for"]');
      await batchPage.evaluate(() => new Promise((done) => setTimeout(done, 250)));
      const seen = await batchPage.evaluate(() => {
        const pop = document.querySelector<HTMLElement>(".t .pop")!;
        const item = pop.querySelector("button")!.getBoundingClientRect();
        return {
          text: document.querySelector<HTMLElement>(".gen-batch")!.innerText.replace(/\s+/g, " "),
          action: document.querySelector<HTMLElement>('tr[data-row-id="d1"] .esg-act')!.innerText,
          menu: pop.innerText.trim(),
          isWhole: pop.contains(document.elementFromPoint(item.left + 4, item.top + 4)) && pop.contains(document.elementFromPoint(item.right - 4, item.bottom - 4)),
          sideways: [...document.querySelectorAll<HTMLElement>("html, .t-scroll")].filter((box) => box.scrollWidth > box.clientWidth + 1).length,
        };
      });
      if (process.env.ZZ_SHOT) {
        for (const theme of ["light", "dark"]) {
          await batchPage.evaluate((name) => { document.documentElement.dataset.theme = name; document.documentElement.style.colorScheme = name; }, theme);
          await batchPage.screenshot({ path: process.env.ZZ_SHOT + "/batch-" + width + "-" + theme + ".png" });
        }
      }
      expect(seen, width + " px").toMatchObject({ action: "Continue", menu: "Discard draft", isWhole: true, sideways: 0 });
      expect(seen.text).toBe("4 documents: 1 to fill in, 2 not opened yet, 1 complete. ZZ UX TEST Lantern Holdings Pte. Ltd. ZZ UX TEST Directors’ resolution ✓ Complete ZZ UX TEST Consent to act as director Not opened yet ZZ UX TEST Kite Pte. Ltd. ZZ UX TEST Directors’ resolution 2 to fill in ZZ UX TEST Consent to act as director Not opened yet");
    }
    await batchPage.close();
  }, 60_000);
});

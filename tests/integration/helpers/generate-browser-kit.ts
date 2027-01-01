import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import { openGenerateScreen, type GenerateScreen } from "../../helpers/open-generate-screen";
import { deleteTestWorkspace } from "./delete-test-workspace";
import { makeGenerateFixture } from "./make-generate-fixture";

// Generate documents in a real Chrome for the tests of one file, with a workspace of its own for each test (makeGenerateFixture) and what a person does there. now: the page, the person (ctx, which a test
// may change) and the workspace of the running test; failures: what the page threw.
// isFramed: in the frame of the app.
export function generateBrowserKit(label: string, isFramed = false) {
  let browser: Browser;
  const now = {} as { page: Page; screen: GenerateScreen; t: Awaited<ReturnType<typeof makeGenerateFixture>>; ctx: Ctx };
  const workspaces: string[] = [];
  const failures: string[] = [];
  const openPage = async () => {
    const page = await browser.newPage();
    page.on("dialog", (dialog) => void dialog.accept());
    page.on("pageerror", (error) => failures.push(String(error)));
    await page.setViewport({ width: 1440, height: 1000 });
    return { page, screen: await openGenerateScreen(page, () => now.ctx, isFramed) };
  };

  beforeAll(async () => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  }, 60_000);
  afterAll(async () => {
    await browser?.close();
    for (const id of workspaces) await deleteTestWorkspace(db, id);
  });
  beforeEach(async () => {
    now.t = await makeGenerateFixture(label);
    workspaces.push(now.t.ws.id);
    now.ctx = now.t.full;
    await now.page?.close();
    failures.length = 0;
    Object.assign(now, await openPage());
  }, 60_000);

  const wait = (ms = 60) => new Promise((done) => setTimeout(done, ms));
  // Nothing typed waits to be read, and nothing is being read.
  const quiet = async () => {
    let before = -1;
    while (before !== now.screen.asked.length) {
      before = now.screen.asked.length;
      await wait(800);
    }
  };
  const paper = async () => (await now.page.$eval(".tpl-paper", (el) => (el as HTMLElement).innerText)).replace(/\s+/g, " ");
  const said = async () => (await now.page.$eval("body", (el) => (el as HTMLElement).innerText)).replace(/\s+/g, " ");
  const button = async (name: string) => {
    await now.page.locator(`::-p-aria([name="${name}"][role="button"])`).click();
    await wait();
  };
  const doc = async (name: string) => {
    // By the overview, in the row of the company on the screen.
    await now.page.evaluate((text) => ([...document.querySelector(".ov-cell.on")!.closest(".ov-table tr, .ov-list>li")!.querySelectorAll<HTMLElement>(".ov-cell")].find((one) => one.getAttribute("aria-label")!.includes(text))!).click(), name);
    await wait(150);
  };
  const company = async (id: string) => {
    await now.page.select('select[aria-label="Company"]', id);
    await now.page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
  };
  const box = (key: string) => `[data-live-key="${key}"] :is(input:not([type=hidden]),select,textarea)`;
  const fill = async (key: string, text: string) => {
    // In the middle of the window: the bar at the foot may cover a box at its edge.
    await now.page.$eval(box(key), (el) => el.scrollIntoView({ block: "center" }));
    await now.page.click(box(key), { count: 3 });
    await now.page.keyboard.press("Backspace");
    await now.page.keyboard.type(text);
    await now.page.keyboard.press("Tab");
    await wait();
  };
  const under = (key: string, name: string) => now.page.evaluate((at, text) => ([...document.querySelectorAll<HTMLElement>(`[data-live-key="${at}"] .live-link`)].find((one) => one.innerText === text)!).click(), key, name);
  // Types into the page itself, after these words.
  const write = async (after: string, text: string) => {
    await now.page.evaluate((words) => {
      const walker = document.createTreeWalker(document.querySelector(".tpl-paper .ProseMirror")!, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const at = walker.currentNode.textContent!.indexOf(words);
        if (at < 0) continue;
        (document.querySelector(".tpl-paper .ProseMirror") as HTMLElement).focus();
        getSelection()!.setPosition(walker.currentNode, at + words.length);
        return;
      }
      throw new Error("Not on the page: " + words);
    }, after);
    await wait();
    await now.page.keyboard.type(text);
    await wait();
  };
  const next = async () => {
    await button("Next: fill in and edit");
    await now.page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
  };
  const start = async (templates: { id: string }[], companies: { id: string }[] = [now.t.companies[0]!]) => {
    await now.screen.open();
    for (const { id } of templates) await tick(id, "template");
    await button("Next: companies");
    for (const { id } of companies) await tick(id, "company");
    await next();
  };
  // Its button in the list, or the one that takes it out of "Selected".
  const tick = async (id: string, kind: "template" | "company") => {
    const name = kind === "template" ? (await db.documentTemplate.findUniqueOrThrow({ where: { id } })).name : (await db.company.findUniqueOrThrow({ where: { id } })).name;
    await now.page.evaluate((text) => ["Add ", "Added "].flatMap((word) => document.querySelector<HTMLElement>(`button[aria-label="${word + text}"]`) ?? [])[0]!.click(), name);
    await wait();
  };
  const create = async () => {
    await button("Generate");
    await now.page.waitForFunction(() => document.body.innerText.includes("Documents generated"), { timeout: 60_000 });
  };
  const made = () => db.generatedDocument.findMany({ where: { workspaceId: now.t.ws.id }, orderBy: { createdAt: "asc" } });
  return { now, failures, openPage, wait, quiet, paper, said, button, doc, company, box, fill, under, write, next, start, tick, create, made };
}

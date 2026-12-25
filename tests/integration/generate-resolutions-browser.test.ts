import "./load-test-env";
import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { chromePath } from "@/lib/pdf/chrome-path";
import { openGenerateScreen, type GenerateScreen } from "../helpers/open-generate-screen";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

// The Resolutions card of Generate documents in a real Chrome, with the real server functions behind it: skipped when Chrome is not installed.
describe.skipIf(!existsSync(chromePath()))("the resolutions of a document, in Chrome", () => {
  let browser: Browser;
  let page: Page;
  let screen: GenerateScreen;
  let t: Awaited<ReturnType<typeof makeResolutionFixture>>;
  const workspaces: string[] = [];
  const failures: string[] = [];

  beforeAll(async () => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  }, 60_000);
  afterAll(async () => {
    await browser?.close();
    for (const id of workspaces) await deleteTestWorkspace(db, id);
  });
  beforeEach(async () => {
    t = await makeResolutionFixture("res-browser");
    workspaces.push(t.workspaceId);
    await page?.close();
    page = await browser.newPage();
    page.on("dialog", (dialog) => void dialog.accept());
    page.on("pageerror", (error) => failures.push(String(error)));
    failures.length = 0;
    await page.setViewport({ width: 1440, height: 1000 });
    screen = await openGenerateScreen(page, () => t.ctx);
  }, 60_000);

  const start = async () => {
    await screen.open();
    await page.click(`.pick-step button[aria-label="Add ${t.template.name}"]`);
    await button("Next: companies");
    await page.click(`.pick-step button[aria-label="Add ${t.company.name}"]`);
    await wait();
    await button("Next: fill in and edit");
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
  };

  const wait = (ms = 80) => new Promise((done) => setTimeout(done, ms));
  const quiet = async () => {
    let before = -1;
    while (before !== screen.asked.length) {
      before = screen.asked.length;
      await wait(800);
    }
  };
  const button = async (name: string) => {
    await page.locator(`::-p-aria([name="${name}"][role="button"])`).click();
    await wait();
  };
  const paper = async () => (await page.$eval(".tpl-paper", (el) => (el as HTMLElement).innerText)).replace(/\s+/g, " ").trim();
  const card = () => page.$$eval(".res-items .tpill b", (all) => all.map((one) => (one as HTMLElement).innerText));
  const menu = async (heading: string, action: string) => {
    await button("Change “" + heading + "”");
    await page.evaluate((text) => [...document.querySelectorAll<HTMLElement>(".pop button")].find((one) => one.innerText === text)!.click(), action);
    await quiet();
  };
  const write = async (after: string, text: string) => {
    await page.evaluate((words) => {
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
    await page.keyboard.type(text);
    await quiet();
  };
  const [BANK, OFFICE] = ["OPENING OF BANK ACCOUNT", "CHANGE OF OFFICE"];

  it("open filled in, change by the card, keep the words written in them, come back with Undo, and are made as shown", async () => {
    await start();
    expect(await card()).toEqual(["1. " + BANK, "2. " + OFFICE]);
    expect(await paper()).toContain("RESOLVED that an account be opened with");
    // The older box for typed text and a second card with the same switches are gone.
    const said = await page.$eval("body", (el) => (el as HTMLElement).innerText);
    expect(said).not.toMatch(/What it says|Resolution items/);
    expect(await page.$$eval(".live-side h2", (all) => all.map((one) => (one as HTMLElement).innerText).filter((one) => /Resolutions|Sections/.test(one)))).toEqual(["Resolutions"]);

    await write("RESOLVED that the office", " of the Company, as agreed,");
    await menu(OFFICE, "Move up");
    expect(await card()).toEqual(["1. " + OFFICE, "2. " + BANK]);
    const moved = await paper();
    expect(moved).toContain("office of the Company, as agreed, move to");
    expect(moved.indexOf("the office")).toBeLessThan(moved.indexOf("an account be opened"));

    await page.click(".live-side input[placeholder^=Nothing]", { count: 3 });
    await page.keyboard.type("ZZ Another subject");
    await quiet();
    expect(await paper()).toMatch(/Ltd\. ZZ Another subject CHANGE OF OFFICE/);
    expect(await paper()).toContain("as agreed, move to");

    await menu(OFFICE, "Remove");
    expect(await card()).toEqual(["1. " + BANK]);
    expect(await paper()).not.toContain("the office");
    // The message's own, not the text editor's.
    await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("button")].filter((one) => one.innerText === "Undo" && !one.closest(".tpl-toolbar")).at(-1)!.click());
    await quiet();
    expect(await card()).toEqual(["1. " + OFFICE, "2. " + BANK]);
    expect(await paper()).toContain("office of the Company, as agreed, move to");

    await page.click(".res-items li:last-child .tpill");
    await quiet();
    expect(await card()).toEqual(["1. " + OFFICE, BANK]);
    expect(await paper()).not.toContain("an account be opened");

    const shown = await paper();
    await button("Generate");
    await page.waitForFunction(() => document.body.innerText.includes("Documents generated"), { timeout: 60_000 });
    const [made] = await db.generatedDocument.findMany({ where: { workspaceId: t.workspaceId } });
    const text = renderLiveHtml({ doc: made!.contentJson, state: made!.liveState } as unknown as LiveDocument).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    expect(text).toContain("as agreed, move to");
    expect(text).not.toContain("an account be opened");
    expect(shown).toContain("as agreed, move to");
    expect(failures).toEqual([]);
  }, 120_000);

  it("show the answer to a clause's question that the draft holds, once it is resumed", async () => {
    await start();
    const box = '[data-live-key="custom.bankName"] :is(input:not([type=hidden]),textarea)';
    await page.type(box, "ZZ Straits Bank");
    await page.keyboard.press("Tab");
    await quiet();
    expect(await paper()).toContain("be opened with ZZ Straits Bank on");
    await button("Save & Exit");
    await page.waitForFunction(() => (window as unknown as { went: string[] }).went.length > 0);
    const [draft] = await db.generationWizardDraft.findMany({ where: { workspaceId: t.workspaceId } });
    await page.evaluate(() => sessionStorage.clear());
    await screen.resume(draft!.id);
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await quiet();
    expect(await paper()).toContain("be opened with ZZ Straits Bank on");
    expect(await page.$eval(box, (el) => (el as HTMLInputElement).value)).toBe("ZZ Straits Bank");
    expect(failures).toEqual([]);
  }, 120_000);

  it("are added from a searched standard clause, a second time with a question of its own, and in own words", async () => {
    await start();
    await button("Add item");
    await page.waitForSelector(".res-clauses button");
    expect(await page.$$eval(".res-clauses button", (all) => all.map((one) => (one as HTMLElement).innerText))).toEqual(["ZZ zz-bank", "ZZ zz-office"]);
    await page.type('input[aria-label="Search standard clauses"]', "bank");
    await page.click(".res-clauses button");
    await quiet();
    expect(await card()).toEqual(["1. " + BANK, "2. " + OFFICE, "3. " + BANK]);
    const keys = await page.$$eval("[data-live-key]", (all) => all.map((one) => (one as HTMLElement).dataset.liveKey!));
    expect(keys.filter((key) => /bankName$/.test(key))).toHaveLength(2);

    await button("Add item");
    await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("[role=tab]")].find((one) => one.innerText === "Write your own")!.click());
    await page.waitForSelector("[role=dialog] textarea");
    await page.type("[role=dialog] input", "ZZ THANKS");
    await page.type("[role=dialog] textarea", "RESOLVED to thank everybody.");
    await button("Add");
    await quiet();
    expect((await card()).at(-1)).toBe("4. ZZ THANKS");
    expect(await paper()).toMatch(/ZZ THANKS RESOLVED to thank everybody\./);
    expect(failures).toEqual([]);
  }, 120_000);

  it("keep what was typed in the blank one when another is added, and it can be taken out and brought back", async () => {
    await db.documentTemplate.update({ where: { id: t.template.id }, data: { resolutionPreset: { subject: "", sections: [] } } });
    await start();
    expect(await card()).toEqual([]);
    // The first field still blank on the paper, filled in through its own small box.
    const fillNext = async (words: string) => {
      await page.click(".tpl-paper .oak-field-blank");
      await page.waitForSelector(".live-pop :is(input,textarea)");
      await page.type(".live-pop :is(input,textarea)", words);
      await page.click(".live-pop button[type=submit]");
      await quiet();
    };
    await fillNext("ZZ TYPED HEADING");
    await fillNext("RESOLVED as typed in the text.");
    expect(await card()).toEqual(["1. ZZ TYPED HEADING"]);

    await button("Add item");
    await page.waitForSelector(".res-clauses button");
    await page.type('input[aria-label="Search standard clauses"]', "office");
    await page.click(".res-clauses button");
    await quiet();
    expect(await card()).toEqual(["1. ZZ TYPED HEADING", "2. " + OFFICE]);
    expect(await paper()).toMatch(/ZZ TYPED HEADING RESOLVED as typed in the text\. CHANGE OF OFFICE/);

    await menu(OFFICE, "Remove");
    await menu("ZZ TYPED HEADING", "Remove");
    expect(await card()).toEqual([]);
    expect(await paper()).not.toContain("as typed in the text");
    await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("button")].filter((one) => one.innerText === "Undo" && !one.closest(".tpl-toolbar")).at(-1)!.click());
    await quiet();
    expect(await card()).toEqual(["1. ZZ TYPED HEADING"]);
    expect(await paper()).toContain("RESOLVED as typed in the text.");
    expect(failures).toEqual([]);
  }, 120_000);
});

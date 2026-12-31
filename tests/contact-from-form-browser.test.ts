import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "./helpers/show-screen-code";

// The submissions Add contact can be filled in from, in a real Chrome, with a stand-in for the server. Skipped when Chrome is not installed.
const CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
  import { AddContactHead } from "@/app/(staff)/contacts/_components/AddContactHead";
  createRoot(document.getElementById("app")).render(<AppRouterContext.Provider value={{ push() {}, refresh() {}, prefetch() {} }}><AddContactHead canFill canLink filled={null} /></AppRouterContext.Provider>);
`;
const ACTION = `
  const row = (id, name, contactId) => ({ id, name, email: id + "@example.test", formTitle: "ZZ UX TEST Onboarding", submittedAt: "2026-12-30T04:00:00.000Z", isLinked: Boolean(contactId), contactId });
  const ROWS = [row("r1", "ZZ Tan Mei", null), row("r2", "ZZ Lim Boon", "c2")];
  export const searchContactResponsesAction = async (query) => query === "fail" ? { ok: false } : { ok: true, rows: ROWS.filter(({ name }) => name.toLowerCase().includes(query)) };
`;

describe.skipIf(!existsSync(chromePath()))("Fill from a form submission, in Chrome", () => {
  let browser: Browser;
  let page: Page;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    await page.setViewport({ width: 390, height: 800 });
    await (await showScreenCode(page, { code: CODE, action: () => ACTION, address: "/contacts/new" }))();
    await page.locator("button ::-p-text(Fill from a form submission)").click();
  }, 60_000);
  afterAll(() => browser?.close());

  const type = async (words: string) => {
    await page.$eval("input", (box) => (box as HTMLInputElement).select());
    await page.keyboard.type(words);
    await page.evaluate(() => new Promise((done) => setTimeout(done, 400)));
  };
  const links = () => page.$$eval(".li a", (all) => all.map((one) => one.textContent + " " + one.getAttribute("href")));
  const note = () => page.$eval(".card [role=status]", (one) => one.textContent);

  it("lists them at once, leads a free one to the page and a linked one to its contact, and fits a phone", async () => {
    await page.waitForSelector(".li");
    expect(await links()).toEqual(["Use /contacts/new?response=r1", "Open contact /contacts/c2"]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });

  it("searches while somebody types, and tells nothing found from a search that failed", async () => {
    await type("tan");
    expect(await links()).toEqual(["Use /contacts/new?response=r1"]);
    await type("nobody");
    expect([await links(), await note()]).toEqual([[], "No submission matches."]);
    await type("fail");
    expect(await note()).toBe("The submissions could not be loaded. Try again.");
  });
});

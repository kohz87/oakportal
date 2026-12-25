import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "./helpers/show-screen-code";

// Link to a record in the intake inbox, in Chrome, with 26 companies of which the page was given 20, and two contacts of one name. The stand-ins for the
// server search the whole lists, as the real ones do, and keep what the dialog asks to link.
const CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { IntakeLinkRecord } from "@/app/(staff)/documents/intake/_components/IntakeLinkRecord";
  const letters = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
  window.companies = letters.map((letter) => ({ value: "co-" + letter, label: "ZZ UX TEST " + letter + " Pte. Ltd." }));
  window.contacts = [{ id: "ct-1", name: "ZZ UX TEST Lim Wei Jie", email: "one@zz-ux.test" }, { id: "ct-2", name: "ZZ UX TEST Lim Wei Jie", email: "two@zz-ux.test" }];
  window.linked = [];
  const root = createRoot(document.getElementById("app"));
  window.again = () => root.render(<IntakeLinkRecord proposalId="p1" company={{ id: "co-A", name: "ZZ UX TEST A Pte. Ltd." }} contact={{ id: "ct-1", name: "ZZ UX TEST Lim Wei Jie" }} companies={window.companies.slice(0, 20)} canSearchContacts={!location.search.includes("no-contacts")} />);
  window.again();
`;
const INSTEAD = {
  "search-company-options-action": "export const searchCompanyOptionsAction = async (text) => window.companies.filter((one) => one.label.toLowerCase().includes(text.toLowerCase())).slice(0, 20);",
  "search-link-contacts-action": "export const searchLinkContactsAction = async (text) => ({ ok: true, rows: window.contacts.filter((one) => one.name.includes(text)) });",
  "next/navigation": "const router = { refresh() {}, push() {}, replace() {} }; export const useRouter = () => router; export const usePathname = () => '/'; export const useSearchParams = () => new URLSearchParams();",
};

describe.skipIf(!existsSync(chromePath()))("Link to a record, in Chrome", () => {
  let browser: Browser;
  let page: Page;
  let load: () => Promise<void>;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    load = await showScreenCode(page, { code: CODE, action: () => "export const linkRecordAction = async (id, link) => { window.linked.push(link); return { ok: true }; };", address: "/", instead: INSTEAD });
  }, 60_000);
  afterAll(() => browser?.close());

  const press = async (text: string, nth = 0) => {
    const handle = await page.waitForFunction((label, at) => [...document.querySelectorAll("button, [role=option]")].filter((one) => one.textContent?.trim() === label && !(one as HTMLButtonElement).disabled)[at], {}, text, nth);
    await (handle as unknown as { click(): Promise<void> }).click();
  };
  const open = async (rights = "") => {
    await load();
    if (rights) {
      await page.evaluate((search) => history.replaceState(null, "", search), "?" + rights);
      await page.addScriptTag({ content: "window.again()" });
    }
    await page.click("[aria-label='More actions for this item']");
    await press("Link to a record");
    await page.waitForSelector("[role=dialog] [role=combobox]");
  };
  const linked = () => page.evaluate(() => (window as unknown as { linked: unknown[] }).linked);

  it.each([["has the focus already", false], ["gets the focus from the click", true]])("reaches a company past the first 20 and sends its id alone, when the box %s", async (_when, blurred) => {
    await open();
    if (blurred) await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    await page.click("[role=dialog] [role=combobox]");
    await page.keyboard.type("test z");
    await press("ZZ UX TEST Z Pte. Ltd.");
    await press("Link");
    await page.waitForFunction(() => (window as unknown as { linked: unknown[] }).linked.length === 1);
    expect(await linked()).toEqual([{ companyId: "co-Z" }]);
  }, 30_000);

  it("of two contacts with one name, links the one that was chosen", async () => {
    await open();
    await page.type("[role=dialog] .stack input", "Lim Wei");
    await press("Choose", 1);
    await press("Link");
    await page.waitForFunction(() => (window as unknown as { linked: unknown[] }).linked.length === 1);
    expect(await linked()).toEqual([{ contactId: "ct-2" }]);
  }, 30_000);

  it("clears a link, and offers nothing to save while nothing changed", async () => {
    await open();
    expect(await page.$$eval("[role=dialog] .acts button", (all) => all.map((one) => [one.textContent, (one as HTMLButtonElement).disabled]))).toEqual([["Remove contact link", false], ["Cancel", false], ["Link", true]]);
    await press("Remove contact link");
    await page.waitForFunction(() => (window as unknown as { linked: unknown[] }).linked.length === 1);
    expect(await linked()).toEqual([{ contactId: null }]);
  }, 30_000);

  it("has no contact search, which would find nobody, for a person who may not read contacts", async () => {
    await open("no-contacts");
    const labels = await page.$$eval("[role=dialog] label", (all) => all.map((one) => one.textContent));
    expect(labels.join()).toContain("Company");
    expect(labels.join()).not.toContain("Search contacts");
  }, 30_000);
});

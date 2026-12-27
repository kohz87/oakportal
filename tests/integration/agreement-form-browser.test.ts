import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "../helpers/show-screen-code";

// The New agreement form in a real Chrome: skipped when Chrome is not installed. No server and no network.
const CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
  import { ToastProvider } from "@/components/ui/Toast";
  import { NewAgreementForm } from "@/app/(staff)/companies/[id]/_components/NewAgreementForm";
  const options = { defaultTemplateId: null, templates: [{ id: "t1", name: "ZZ Letter", wordTemplate: false, wordFileMissing: false }], variants: [], relatedCompanies: [], canPickContacts: true, canAddOfficer: true, officers: [{ id: "o1", key: "contact:c1", name: "ZZ Ang", role: "Nominee director, secretary" }, { id: "o2", key: "name:zz bala", name: "ZZ Bala", role: "Director" }] };
  window.openForm = () => createRoot(document.getElementById("app")).render(<AppRouterContext.Provider value={{ push() {}, replace() {}, refresh() {} }}><ToastProvider><NewAgreementForm companyId="zz" options={options} /></ToastProvider></AppRouterContext.Provider>);
  window.openForm();
`;
const party = (key: string, name: string) => ({ key, name, detail: name.toLowerCase().replace(" ", ".") + "@example.com", roles: [], sources: ["contacts"], corporate: false });
const ACTION = (name: string) =>
  name === "search-party-contacts-action"
    ? "export const searchPartyContactsAction = async () => ({ ok: true, parties: " + JSON.stringify([party("contact:c1", "ZZ Ang"), party("contact:c7", "ZZ Adviser")]) + " });"
    : "export const " + name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase()) + " = async () => ({ ok: true });";

describe.skipIf(!existsSync(chromePath()))("the people of a new agreement in Chrome", () => {
  let browser: Browser;
  let page: Page;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
  }, 60_000);
  afterAll(() => browser?.close());

  it("somebody from the contacts is added beside the officers, not twice, and is sent with them until unticked", async () => {
    await page.setViewport({ width: 1000, height: 1100 });
    await (await showScreenCode(page, { code: CODE, action: ACTION, address: "/companies/zz" }))();
    const settle = () => page.evaluate(() => new Promise((done) => setTimeout(done, 400)));
    const sent = () => page.evaluate(() => new FormData(document.querySelector("form")!).getAll("signerOfficerIds"));
    await page.waitForSelector('[aria-label="Add from the contacts to Signers"]');
    await page.click('input[name="signerOfficerIds"][value="o2"]');
    await page.click('[aria-label="Add from the contacts to Signers"]');
    await page.type(".add-person input[type=search], .add-person input:not([type=checkbox])", "ZZ A");
    await settle();
    const found = await page.$$eval(".add-person .party-list input", (all) => all.map((one) => (one as HTMLInputElement).disabled));
    // ZZ Ang is an officer listed above already.
    expect(found).toEqual([true, false]);
    // Regression: the boxes and names found stood some pixels beside those of the list above them.
    const places = (rows: string, name: string) => page.$$eval(rows, (all, inner) => all.map((row) => [row.querySelector("input")!, row.querySelector(inner)!].map((one) => { const { left, width } = one.getBoundingClientRect(); return [left, one instanceof HTMLInputElement ? width : 0]; })), name);
    const listed = await places('.tgl:has([name="signerOfficerIds"])', "b");
    for (const row of await places(".add-person .check-row", ".party-name")) expect(row).toEqual(listed[0]);
    const [name, detail] = await page.$eval(".add-person .check-row", (row) => [...row.querySelectorAll(".party-name, .sub")].map((one) => { const range = document.createRange(); range.selectNodeContents(one); return range.getBoundingClientRect().left; }));
    expect(detail).toBe(name);
    if (process.env.ZZ_SHOT) await page.screenshot({ path: process.env.ZZ_SHOT + "/form-open.png", fullPage: true });
    await page.click(".add-person .party-list li:nth-child(2) input");
    await settle();
    expect(await sent()).toEqual(["o2", "contact:c7"]);
    expect(await page.evaluate(() => document.activeElement?.getAttribute("aria-label"))).toBe("Add from the contacts to Signers");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (process.env.ZZ_SHOT) await page.screenshot({ path: process.env.ZZ_SHOT + "/form-added.png", fullPage: true });
    await page.click('input[name="signerOfficerIds"][value="contact:c7"]');
    expect(await sent()).toEqual(["o2"]);
  }, 60_000);
});

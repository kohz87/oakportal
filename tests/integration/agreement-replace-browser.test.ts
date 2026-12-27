import { existsSync } from "node:fs";
import puppeteer, { type Browser } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "../helpers/show-screen-code";

// The Edit draft card in a real Chrome: skipped when Chrome is not installed. No server and no network.
const CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
  import { ToastProvider } from "@/components/ui/Toast";
  import { AgreementDraftEditor } from "@/app/(staff)/money/agreements/[id]/_components/AgreementDraftEditor";
  const view = { id: "zz", primaryCompanyId: "c", agreementDate: "2026-12-01", effectiveDate: null, termMonths: 12, entities: [], items: [], representatives: [{ id: "o1" }], signerOfficerIds: ["o1", "contact:c9"] };
  const row = (id, name, role, ticked) => ({ id, key: id, name, role, ticked });
  const officers = (first) => [row("o1", "ZZ Ang", "Nominee director, secretary", first), row("o2", "ZZ Bala", "Director", false)];
  const choices = { gone: [{ id: "contact:c9", name: "ZZ Leaver" }], canPickContacts: true, representatives: officers(true), signers: [...officers(true), row("contact:c9", "ZZ Leaver", "not in the contacts any more", true)] };
  const root = createRoot(document.getElementById("app"));
  window.show = (isGone) => root.render(<AppRouterContext.Provider value={{ push() {}, replace() {}, refresh() {} }}><ToastProvider><AgreementDraftEditor view={view} choices={isGone ? choices : null} /></ToastProvider></AppRouterContext.Provider>);
  window.show(true);
`;
// The save is refused, and keeps what was sent.
const ACTION = (name: string) => "export const " + name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase()) + " = async (_before, form) => { window.sent = form && form.getAll ? { signers: form.getAll('signerOfficerIds'), chosen: form.get('peopleChosen') } : null; return { ok: false, error: 'ZZ refused', fieldErrors: {} }; };";

describe.skipIf(!existsSync(chromePath()))("somebody an agreement names who is gone, in Chrome", () => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  }, 60_000);
  afterAll(() => browser?.close());

  it.each([1000, 390])("is named on the draft at %i wide, with a place to choose again; the ticks stay after a refused save, and without anybody gone there is no such place", async (width) => {
    const page = await browser.newPage();
    await page.setViewport({ width, height: 1100 });
    await (await showScreenCode(page, { code: CODE, action: ACTION, address: "/money/agreements/zz" }))();
    const ticked = () => page.$$eval('input[name="signerOfficerIds"]:checked', (all) => all.map((one) => (one as HTMLInputElement).value));
    await page.waitForSelector('input[name="signerOfficerIds"]');
    expect(await page.$eval("form", (one) => one.textContent)).toContain("ZZ Leaver is not in the contacts any more. Untick them, and choose who takes their place.");
    expect(await ticked()).toEqual(["o1", "contact:c9"]);
    if (process.env.ZZ_SHOT) await page.screenshot({ path: process.env.ZZ_SHOT + "/replace-" + width + ".png", fullPage: true });
    await page.click('input[name="signerOfficerIds"][value="contact:c9"]');
    await page.click('input[name="signerOfficerIds"][value="o2"]');
    await page.click('button[type="submit"]');
    await page.waitForFunction(() => document.body.textContent!.includes("ZZ refused"));
    expect(await page.evaluate(() => (window as unknown as { sent: unknown }).sent)).toEqual({ signers: ["o1", "o2"], chosen: "yes" });
    expect(await ticked()).toEqual(["o1", "o2"]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.evaluate(() => (window as unknown as { show: (isGone: boolean) => void }).show(false));
    await page.waitForFunction(() => !document.querySelector('input[name="signerOfficerIds"]'));
    await page.close();
  }, 60_000);
});

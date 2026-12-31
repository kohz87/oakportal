import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "./helpers/show-screen-code";

// The Officers card with one who leaves later and one with no end date.
const CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { ToastProvider } from "@/components/ui/Toast";
  import { OfficersCard } from "@/app/(staff)/companies/[id]/_components/OfficersCard";
  const later = new Date(Date.now() + 90 * 86400000);
  const officer = (id, cessationDate) => ({ id, name: "ZZ " + id, role: "DIRECTOR", isCurrent: true, appointmentDate: new Date("2020-01-05"), cessationDate });
  window.sent = [];
  createRoot(document.getElementById("app")).render(<ToastProvider><OfficersCard companyId="c1" view={{ officers: [officer("leaves", later), officer("stays", null)], openContactIds: [] }} contactOptions={[]} /></ToastProvider>);
`;
const act = (name: string) => "export const " + name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase()) + " = async (_, data) => { window.sent.push(['" + name + "', Object.fromEntries(data)]); return { ok: true }; };";
const INSTEAD = { "next/navigation": "const router = { refresh() {}, push() {}, replace() {} }; export const useRouter = () => router; export const usePathname = () => '/'; export const useSearchParams = () => new URLSearchParams(); export const unstable_rethrow = () => {};" };

describe.skipIf(!existsSync(chromePath()))("Remove end date, in Chrome", () => {
  let browser: Browser;
  let page: Page;
  let load: () => Promise<void>;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    load = await showScreenCode(page, { code: CODE, action: act, address: "/", instead: INSTEAD });
  }, 60_000);
  afterAll(() => browser?.close());

  const open = async (nth: number) => {
    await load();
    const handle = await page.waitForFunction((at) => [...document.querySelectorAll("tbody button")].filter((one) => one.textContent?.trim() === "End appointment")[at], {}, nth);
    await (handle as unknown as { click(): Promise<void> }).click();
    await page.waitForSelector("[role=dialog] form");
  };
  const buttons = () => page.$$eval("[role=dialog] .acts button", (all) => all.map((one) => one.textContent?.trim()));

  it("is offered while the end date lies ahead, sends the officer and closes the dialog", async () => {
    await open(0);
    expect(await buttons()).toEqual(["Remove end date", "Cancel", "End appointment"]);
    await page.evaluate(() => ([...document.querySelectorAll("[role=dialog] button")].find((one) => one.textContent?.trim() === "Remove end date") as HTMLElement).click());
    await page.waitForFunction(() => !document.querySelector("[role=dialog] form"));
    expect(await page.evaluate(() => (window as unknown as { sent: unknown }).sent)).toEqual([["remove-officer-end-action", { companyId: "c1", officerId: "leaves" }]]);
  }, 30_000);

  it("is not there for one who has no end date", async () => {
    await open(1);
    expect(await buttons()).toEqual(["Cancel", "End appointment"]);
  }, 30_000);
});

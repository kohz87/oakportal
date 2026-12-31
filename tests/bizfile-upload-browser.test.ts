import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import puppeteer, { type Browser, type ElementHandle, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "./helpers/show-screen-code";

// Upload BizFile in a real Chrome: a file is dropped or chosen, and the stand-in for the server keeps what it is sent. Skipped when Chrome is not installed.
const CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
  import { BizfileUploadScreen } from "@/app/(staff)/companies/bizfile/_components/BizfileUploadScreen";
  window.sent = [];
  window.show = (startWithNew) => createRoot(document.getElementById("app")).render(<AppRouterContext.Provider value={{ push() {}, refresh() {}, prefetch() {} }}><BizfileUploadScreen companies={[{ id: "c1", name: "ZZ UX TEST Pte. Ltd." }]} scopeCompanyId={null} canChooseModel canCreateCompany startWithNew={startWithNew} /></AppRouterContext.Provider>);
`;
const ACTIONS: Record<string, string> = {
  "upload-bizfile-action": `export const uploadBizfileAction = async (_, data) => { window.sent.push({ company: data.get("companyId"), files: data.getAll("file").map((one) => one.name) }); await window.hold; return { status: "error", error: "ZZ answered", fieldErrors: {} }; };`,
  "review-for-existing-company-action": "export const reviewBizfileForExistingCompanyAction = async () => ({});",
};
type Win = { sent: { company: string; files: string[] }[]; hold?: Promise<void>; show(startWithNew: boolean): void };

describe.skipIf(!existsSync(chromePath()))("Upload BizFile, in Chrome", () => {
  const folder = mkdtempSync(join(tmpdir(), "zz-bizfile-"));
  const file = join(folder, "zz-bizfile.pdf");
  let browser: Browser;
  let page: Page;
  let load: () => Promise<void>;
  beforeAll(async () => {
    writeFileSync(file, "%PDF-1.4 ZZ UX TEST");
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    load = await showScreenCode(page, { code: CODE, action: (name) => ACTIONS[name]!, address: "/companies/bizfile", instead: { "search-company-options-action": "export const searchCompanyOptionsAction = async () => ({ ok: true, options: [] });" } });
  }, 60_000);
  afterAll(async () => {
    await browser?.close();
    rmSync(folder, { recursive: true, force: true });
  });
  beforeEach(() => load());

  const show = async (startWithNew: boolean) => {
    await page.evaluate((isNew) => (window as unknown as Win).show(isNew), startWithNew);
    await page.waitForSelector(".drop");
  };
  const settle = () => page.evaluate(() => new Promise((done) => setTimeout(done, 150)));
  const sent = () => page.evaluate(() => (window as unknown as Win).sent);
  // What the browser does with a drop nobody takes: it leaves the page for the file. Returns whether the page took both.
  const drop = async (...names: string[]) => {
    const taken = await page.$eval(".drop", (zone, all) => {
      const data = new DataTransfer();
      for (const name of all) data.items.add(new File(["%PDF-1.4"], name, { type: "application/pdf" }));
      const send = (type: string) => !zone.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: data }));
      return [send("dragover"), send("drop")];
    }, names);
    await settle();
    return taken;
  };
  const choose = async () => {
    await ((await page.$("input[type=file]")) as ElementHandle<HTMLInputElement>).uploadFile(file);
    await settle();
  };
  const pickCompany = async () => {
    await page.click("[role=combobox]");
    await page.locator("[role=option] ::-p-text(ZZ UX TEST)").click();
    await settle();
  };

  it("sends a chosen file, and one chosen again after an answer", async () => {
    await show(true);
    await choose();
    await choose();
    expect(await sent()).toEqual([{ company: "new", files: ["zz-bizfile.pdf"] }, { company: "new", files: ["zz-bizfile.pdf"] }]);
    expect(await page.$eval("form", (form) => (form as HTMLElement).innerText)).toContain("ZZ answered");
  });

  it("takes a dropped file, the first of several", async () => {
    await show(true);
    expect(await drop("zz-dropped.pdf", "zz-second.pdf")).toEqual([true, true]);
    expect(await sent()).toEqual([{ company: "new", files: ["zz-dropped.pdf"] }]);
  });

  it("leaves a file dropped while another is read, and stays on the page", async () => {
    await show(true);
    await page.evaluate(() => void ((window as unknown as Win).hold = new Promise(() => undefined)));
    await drop("zz-first.pdf");
    expect(await drop("zz-late.pdf")).toEqual([true, true]);
    expect((await sent()).map(({ files }) => files)).toEqual([["zz-first.pdf"]]);
  });

  it.each(["chosen", "dropped"])("keeps a file that is %s before the company, and sends it with the company once that is picked", async (way) => {
    await show(false);
    await (way === "chosen" ? choose() : drop("zz-bizfile.pdf"));
    expect(await sent()).toEqual([]);
    expect(await page.$eval("form", (form) => (form as HTMLElement).innerText)).toContain("zz-bizfile.pdf is ready.");
    await pickCompany();
    expect(await sent()).toEqual([{ company: "c1", files: ["zz-bizfile.pdf"] }]);
  });
});

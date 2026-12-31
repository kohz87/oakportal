import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "./helpers/show-screen-code";

const CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { RunCheckButton } from "@/app/(staff)/_shared/screening/RunCheckButton";
  const one = (key, name, isChosen = true, blocked = null) => ({ key, name, about: blocked ?? "Director. Searched by name, country (Singapore), date of birth and gender.", isChosen, blocked });
  const candidates = [one("company", "ZZ UX TEST Pte. Ltd."), one("k1", "ZZ Tan Mei"), one("k2", "ZZ Just Checked", false), one("k3", "ZZ Unlinked", false, "No contact linked, so they can’t be checked.")];
  createRoot(document.getElementById("app")).render(<RunCheckButton target={{ companyId: "c1" }} name="ZZ UX TEST Pte. Ltd." candidates={candidates} isReady />);
`;

// The "Run check" dialog in a real browser: what is ticked, what it can cost and what is sent.
describe("the dialog of a Sentroweb check", { timeout: 60_000 }, () => {
  let browser: Browser;
  let page: Page;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    const action = (name: string) => `export const ${name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase())} = async (_, data) => { window.sent = [...data.entries()]; return { ok: true }; };`;
    await (await showScreenCode(page, { code: CODE, action, address: "/companies/c1" }))();
  }, 60_000);
  afterAll(() => browser.close());

  const words = () => page.$eval("[role=dialog]", (dialog) => (dialog as HTMLElement).innerText);

  it("counts the credits as names are ticked, and sends exactly those names", async () => {
    await page.click("button");
    await page.waitForSelector("[role=dialog] input[name=keys]");
    expect(await words()).toContain("Uses up to 2 credits");
    await page.click("input[value=k1]");
    expect(await words()).toContain("Uses up to 1 credit\n");
    await page.click("input[value=k2]");
    expect(await words()).toContain("Uses up to 2 credits");
    expect(await page.$eval("input[value=k3]", (box) => (box as HTMLInputElement).disabled)).toBe(true);
  });

  it("fits a phone: nothing sideways, and Cancel and Run check on one line", async () => {
    await page.setViewport({ width: 390, height: 800 });
    const { sideways, tops } = await page.evaluate(() => ({
      sideways: [...document.querySelectorAll("[role=dialog], [role=dialog] *")].filter((one) => one.getBoundingClientRect().right > window.innerWidth + 1).length,
      tops: [...document.querySelectorAll("[role=dialog] .acts.end .btn")].map((one) => Math.round(one.getBoundingClientRect().top)),
    }));
    expect(sideways).toBe(0);
    expect(tops).toHaveLength(2);
    expect(tops[0]).toBe(tops[1]);
    await page.click("[role=dialog] button[type=submit]");
    await page.waitForFunction(() => "sent" in window);
    expect(await page.evaluate(() => (window as unknown as { sent: [string, string][] }).sent)).toEqual([["companyId", "c1"], ["keys", "company"], ["keys", "k2"]]);
    await page.waitForFunction(() => !document.querySelector("[role=dialog]"));
  });
});

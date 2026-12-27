import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "./helpers/show-screen-code";

// A long form whose button is far down, and what Next does with redirect() in its action: the address changes and the other page takes the form's place, while the action never comes back to the form.
const CODE = `
  import "@/styles/index.css";
  import { useState } from "react";
  import { createRoot } from "react-dom/client";
  import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
  function Form({ action }) {
    const { blocked, formProps } = useKeptForm(action, null);
    return <form {...formProps}><div style={{ height: 3000 }} /><button disabled={blocked}>Create draft</button></form>;
  }
  function App() {
    const [isGone, setGone] = useState(false);
    window.leave = (path) => { if (path) history.pushState(null, "", path); setGone(true); };
    return isGone ? <div id="next" style={{ height: 5000 }}>ZZ next page</div> : <Form action={() => new Promise(() => {})} />;
  }
  createRoot(document.getElementById("app")).render(<App />);
`;

let browser: Browser;
let page: Page;
let load: () => Promise<void>;
beforeAll(async () => {
  if (!existsSync(chromePath())) return;
  browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  page = await browser.newPage();
  load = await showScreenCode(page, { code: CODE, action: () => "", address: "/money/agreements/new" });
}, 60_000);
afterAll(() => browser?.close());

// Regression, 28 Dec 2026: after "Create draft" the agreement's page opened some 600 px down, with the way back to the documents out of sight.
it.skipIf(!existsSync(chromePath()))("a page a form's action leads to opens at its top, and nothing moves when a form goes for another reason", async () => {
  const leave = async (isSent: boolean, path: string | null) => {
    await load();
    await page.waitForSelector("button:not([disabled])");
    await page.evaluate(() => scrollTo(0, 2000));
    if (isSent) await page.click("button");
    const before = await page.evaluate(() => scrollY);
    await page.evaluate((to) => (window as unknown as { leave(to: string | null): void }).leave(to), path);
    await page.waitForSelector("#next");
    await page.evaluate(() => new Promise((done) => setTimeout(done, 100)));
    return { before, after: await page.evaluate(() => scrollY) };
  };
  const made = await leave(true, "/money/agreements/zz");
  expect(made.before).toBeGreaterThan(1000);
  expect(made.after).toBe(0);
  for (const still of [await leave(false, "/money/agreements/zz"), await leave(true, null), await leave(true, "/money/agreements/zz#people")]) expect(still.after).toBe(still.before);
}, 60_000);

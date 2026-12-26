import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "./helpers/show-screen-code";

// A page with unsaved work between others of the app, as Next.js keeps them: entries of one document, and a listener on the window (registered before any page of the app) that draws the page the browser came to.
const CODE = `
  import "@/styles/index.css";
  import { useEffect, useState } from "react";
  import { createRoot } from "react-dom/client";
  import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
  import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
  import { UnsavedChangesGuard } from "@/components/ui/UnsavedChangesGuard";
  import { tellBackFirst } from "@/components/ui/tell-back-first";
  tellBackFirst();
  let draw = () => {};
  window.drawn = [];
  const go = (path) => { history.pushState({ __NA: true }, "", path); draw(location.pathname); };
  window.go = go;
  window.addEventListener("popstate", () => { window.drawn.push(location.pathname); draw(location.pathname); });
  function Form() {
    const [text, setText] = useState("");
    return <><label>Words <input id="words" value={text} onChange={(event) => setText(event.target.value)} /></label><button id="save" onClick={() => setText("")}>Save</button><UnsavedChangesGuard dirty={text !== ""} /></>;
  }
  function App() {
    const [path, setPath] = useState(location.pathname);
    useEffect(() => { draw = setPath; }, []);
    return <AppRouterContext.Provider value={{ push: go }}><PathnameContext.Provider value={path}>{path === "/form" ? <Form /> : <p id="at">{path}</p>}</PathnameContext.Provider></AppRouterContext.Provider>;
  }
  createRoot(document.getElementById("app")).render(<App />);
`;

type Win = { go(path: string): void; drawn: string[] };

describe.skipIf(!existsSync(chromePath()))("leaving a page with unsaved work by the browser's own Back and Forward, in Chrome", () => {
  let browser: Browser;
  let page: Page;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  }, 60_000);
  afterAll(() => browser?.close());

  const rest = () => page.evaluate(() => new Promise((done) => setTimeout(done, 200)));
  const path = () => page.evaluate(() => location.pathname);
  const move = async (steps: number) => {
    await page.evaluate((by) => history.go(by), steps);
    await rest();
  };
  const asks = async () => (await page.$$("[role=dialog]")).length > 0;
  const press = async (name: string) => {
    await page.locator(`::-p-aria([name="${name}"][role="button"])`).click();
    await rest();
  };
  const words = () => page.$eval("#words", (box) => (box as HTMLInputElement).value);
  const go = async (to: string) => {
    await page.evaluate((one) => (window as unknown as Win).go(one), to);
    await rest();
  };
  // /one, /two, the form, and /three after it: the form was come back to, so both ways are open.
  beforeEach(async () => {
    page = await browser.newPage();
    await (await showScreenCode(page, { code: CODE, action: () => "", address: "/one" }))();
    for (const to of ["/two", "/form", "/three"]) await go(to);
    await move(-1);
    expect(await path()).toBe("/form");
    await page.type("#words", "ZZ my words");
    await page.evaluate(() => void ((window as unknown as Win).drawn = []));
  });

  it.each([["Back", -1, "/two"], ["Back twice", -2, "/one"], ["Forward", 1, "/three"]])("%s asks first; Keep editing keeps every word and its place, Leave goes where it was going", async (_, steps, to) => {
    await move(steps);
    expect([await path(), await words(), await asks()]).toEqual(["/form", "ZZ my words", true]);
    expect(await page.evaluate(() => (window as unknown as Win).drawn)).toEqual([]);
    await press("Keep editing");
    expect([await path(), await words(), await asks()]).toEqual(["/form", "ZZ my words", false]);
    await move(steps);
    expect(await asks()).toBe(true);
    await press("Leave");
    expect(await path()).toBe(to);
    expect(await page.$eval("#at", (at) => at.textContent)).toBe(to);
  }, 30_000);

  it("two quick presses of Back, and one while it asks, are still one question", async () => {
    await page.evaluate(() => {
      history.back();
      setTimeout(() => history.back(), 5);
    });
    await rest();
    expect([await path(), await words(), await asks()]).toEqual(["/form", "ZZ my words", true]);
    await move(-1);
    expect([await path(), await words(), (await page.$$("[role=dialog]")).length]).toEqual(["/form", "ZZ my words", 1]);
    await press("Keep editing");
    expect(await words()).toBe("ZZ my words");
  }, 30_000);

  it("asks nothing on the way through a mark of the same page, or when all is saved", async () => {
    await page.evaluate(() => history.pushState({ __NA: true }, "", "/form#part"));
    await move(-1);
    expect([await path(), await words(), await asks()]).toEqual(["/form", "ZZ my words", false]);
    await move(-1);
    expect(await asks()).toBe(true);
    await press("Keep editing");
    await page.click("#save");
    await move(-1);
    expect([await path(), await asks()]).toEqual(["/two", false]);
  }, 30_000);
});

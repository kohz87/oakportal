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
  import { ProfileMenu } from "@/components/shell/ProfileMenu";
  import { UnsavedChangesGuard } from "@/components/ui/UnsavedChangesGuard";
  import { numberHistory } from "@/components/ui/number-history";
  import { tellBackFirst } from "@/components/ui/tell-back-first";
  numberHistory();
  tellBackFirst();
  // Next.js gives the first entry a state too.
  history.replaceState({ __NA: true }, "", location.href);
  let draw = () => {};
  window.drawn = [];
  const go = (path) => { history.pushState({ __NA: true }, "", path); draw(location.pathname); };
  window.go = go;
  window.signedOut = 0;
  const signOut = async () => { window.signedOut += 1; };
  window.addEventListener("popstate", () => { window.drawn.push(location.pathname); draw(location.pathname); });
  function Form() {
    const [text, setText] = useState("");
    return <><label>Words <input id="words" value={text} onChange={(event) => setText(event.target.value)} /></label><button id="save" onClick={() => setText("")}>Save</button><UnsavedChangesGuard dirty={text !== ""} dialog={location.search !== "?quiet"} /></>;
  }
  function App() {
    const [path, setPath] = useState(location.pathname);
    useEffect(() => { draw = setPath; }, []);
    return <AppRouterContext.Provider value={{ push: go }}><PathnameContext.Provider value={path}><ProfileMenu user={{ name: "ZZ Tan", role: "Staff" }} signOut={signOut} />{path === "/form" ? <Form /> : <p id="at">{path}</p>}</PathnameContext.Provider></AppRouterContext.Provider>;
  }
  createRoot(document.getElementById("app")).render(<App />);
`;

type Win = { go(path: string): void; drawn: string[]; signedOut: number };

// Older Safari and Firefox have no Navigation API: they do not say which way somebody went.
describe.skipIf(!existsSync(chromePath())).each([["", true], [" without the Navigation API", false]])("leaving a page with unsaved work by the browser's own Back and Forward, in Chrome%s", (_name, hasNavigation) => {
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
    if (!hasNavigation) await page.evaluateOnNewDocument(() => void Object.defineProperty(window, "navigation", { value: undefined }));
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

  const signedOut = () => page.evaluate(() => (window as unknown as Win).signedOut);
  const logOut = async () => {
    await press("ZT profile menu");
    await press("Log out");
  };
  it("Log out asks first too; Keep editing stays signed in with every word, Leave signs out, and with all saved it asks nothing", async () => {
    await logOut();
    expect([await signedOut(), await words(), await asks()]).toEqual([0, "ZZ my words", true]);
    await press("Keep editing");
    expect([await signedOut(), await words(), await asks()]).toEqual([0, "ZZ my words", false]);
    await logOut();
    await press("Leave");
    expect([await signedOut(), await asks()]).toEqual([1, false]);
    await page.click("#save");
    await logOut();
    expect([await signedOut(), await asks()]).toEqual([2, false]);
  }, 30_000);

  // A page that saves itself lets links go; signing out would end the session before it could save.
  it("Log out asks also on a page that saves what is left by itself", async () => {
    await page.evaluate(() => history.replaceState(history.state, "", "/form?quiet"));
    await page.type("#words", "!");
    await logOut();
    expect([await signedOut(), await asks()]).toEqual([0, true]);
  }, 30_000);
});

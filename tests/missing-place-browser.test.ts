import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "./helpers/show-screen-code";

const CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { ShowMissingPlace } from "@/app/(staff)/documents/generate/_components/ShowMissingPlace";
  window.openText = (html) => {
    document.getElementById("app").innerHTML = "<div id='bar'></div><div class='ProseMirror' contenteditable='true'></div>";
    document.querySelector(".ProseMirror").innerHTML = html;
    createRoot(document.getElementById("bar")).render(<ShowMissingPlace />);
  };
`;
const BEFORE = "<p>ZZ before</p>".repeat(80);

// The way from a refused draft to the place in its text, in a real Chrome: skipped when Chrome is not installed.
describe.skipIf(!existsSync(chromePath()))("Show the place, in Chrome", () => {
  let browser: Browser;
  let page: Page;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    await (await showScreenCode(page, { code: CODE, action: () => "", address: "/" }))();
  }, 60_000);
  afterAll(() => browser?.close());

  const press = async (html: string) => {
    await page.evaluate((text) => (window as unknown as { openText(html: string): void }).openText(text), html);
    await page.waitForSelector("#bar button");
    await page.click("#bar button");
    return page.evaluate(() => {
      const box = getSelection()!.rangeCount ? getSelection()!.getRangeAt(0).getBoundingClientRect() : null;
      return { words: getSelection()!.toString(), isSeen: box !== null && box.top >= 0 && box.bottom <= innerHeight, says: document.querySelector("#bar [role=status]")!.textContent };
    });
  };

  it("brings the notice or the code into sight and selects it, also when its letters look different", async () => {
    for (const [html, words] of [
      ["<p>ZZ [missing section: ZZ_Terms] here</p>", "[missing section: ZZ_Terms]"],
      ["<p>ZZ [missing partial: ZZ_Terms]</p>", "[missing partial: ZZ_Terms]"],
      ["<p>{{&gt; ZZ_<strong>Bank</strong>_Terms}} after</p>", "{{> ZZ_Bank_Terms}}"],
      ["<ul><li><p>ZZ {<em>{&gt; zz</em>}}</p></li></ul>", "{{> zz}}"],
    ] as const) expect(await press(BEFORE + html + BEFORE), html).toEqual({ words, isSeen: true, says: "" });
  });

  it("says when it is not there any more, and takes nothing over two paragraphs for it", async () => {
    expect(await press("<p>ZZ {{</p><p>&gt; zz}}</p>")).toMatchObject({ says: "It is not in the text below any more. Save the document." });
  });
});

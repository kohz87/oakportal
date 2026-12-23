// @vitest-environment node
import { existsSync } from "node:fs";
import puppeteer, { type Browser } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { wrapDocumentHtml } from "@/server/generation/wrap-document-html";
import { breakLongWords } from "./break-long-words";
import { chromePath } from "./chrome-path";
import { holdCellEnds } from "./hold-cell-ends";

const ROWS = 300;
const cell = (text: string, style = "") => "<td" + (style ? ' style="' + style + '"' : "") + '><p style="margin-bottom:4pt">' + text + "</p></td>";
const table = (row: (at: number) => string) => '<table class="tpl-table"><tbody>' + Array.from({ length: ROWS }, (_, at) => "<tr>" + row(at) + "</tr>").join("") + "</tbody></table>";

// How often the browser lays the page out anew is what makes a long table slow, and is the same on every computer.
describe.runIf(existsSync(chromePath()))("a table of some hundred rows, set line by line in the browser", () => {
  let browser: Browser;
  beforeAll(async () => void (browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox"] })));
  afterAll(() => browser.close());
  const layouts = async (body: string, run: string) => {
    const page = await browser.newPage();
    await page.setContent(wrapDocumentHtml(body, "gelasio"));
    await page.evaluate("document.querySelector('main').style.width = '170mm'; document.body.offsetWidth");
    const before = (await page.metrics()).LayoutCount!;
    await page.evaluate("globalThis.__name ??= (one) => one;(" + run + ")(document.querySelector('main'))");
    const after = (await page.metrics()).LayoutCount!;
    const done = (await page.evaluate("[document.querySelectorAll('[style*=\"--oak-end\"]').length, document.querySelector('main').scrollWidth - document.querySelector('main').clientWidth]")) as [number, number];
    await page.close();
    return { count: after - before, done };
  };

  it("measures all its rows before it changes any", async () => {
    const { count, done } = await layouts(table((at) => cell("ZZ " + at, "--oak-over:1pt") + cell("ZZ words", "--oak-over:1pt")), holdCellEnds.toString());
    expect(done[0]).toBe(ROWS * 2);
    expect(count).toBeLessThanOrEqual(3);
  }, 60_000);

  it("finds the words to break in a few steps, however many there are", async () => {
    const { count, done } = await layouts(table((at) => cell("ZZ " + at) + cell("zz" + "abcdefghijklmnopqrstuvwxyz".repeat(5).slice(0, 80 + (at % 50)) + "@example.com") + cell("ZZ")), breakLongWords.toString());
    expect(done[1]).toBeLessThanOrEqual(1);
    expect(count).toBeLessThanOrEqual(25);
  }, 60_000);
});

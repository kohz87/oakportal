import type { Page } from "puppeteer-core";

// A page is first laid out for the screen, and there Chrome rounds the width of letters to whole dots. This many dots to one makes that too little to matter.
const FINE = 8;

// Runs a function that sets the lines of the text, given as its source, while the text is as wide as it prints. run gets the text and one setting.
export async function runOnLines(page: Page, run: string, setting: boolean, textWidthMm: number): Promise<void> {
  const before = page.viewport();
  await page.setViewport({ width: 1000, height: 1000, deviceScaleFactor: FINE });
  await page.evaluate(async () => void (await document.fonts.ready));
  await page.evaluate("globalThis.__name ??= (one) => one;(() => { const text = document.querySelector('main') ?? document.body; text.style.width = '" + textWidthMm + "mm'; (" + run + ")(text, " + setting + "); text.style.width = ''; })()");
  await page.setViewport(before);
}

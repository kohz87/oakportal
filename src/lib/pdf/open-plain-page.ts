import type { Browser, Page } from "puppeteer-core";

// An empty page for a plain document or letterhead: no scripts run in it, and nothing is fetched but inline data: URLs.
export async function openPlainPage(browser: Browser, timeoutMs: number): Promise<Page> {
  const page = await browser.newPage();
  page.setDefaultTimeout(timeoutMs);
  page.setDefaultNavigationTimeout(timeoutMs);
  await page.setJavaScriptEnabled(false);
  await page.setRequestInterception(true);
  page.on("request", (request) => {
    const url = request.url();
    if (url.startsWith("data:") || url === "about:blank") void request.continue();
    else void request.abort();
  });
  return page;
}

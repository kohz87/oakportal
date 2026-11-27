import { NAV_TIMEOUT_MS, BASE_URL } from "./constants.mjs";

// Opens a list page and returns the id from the first link under linkPrefix (for example "/companies/"),
// skipping fixed sub-pages such as "new". When openSelector is given, the first match is clicked first (a "..." menu that
// holds the link). Returns "" when nothing is found.
export async function firstRecordId(page, listUrl, linkPrefix, openSelector) {
  try {
    await page.goto(BASE_URL + listUrl, { waitUntil: "networkidle", timeout: NAV_TIMEOUT_MS });
    if (openSelector) await page.locator(openSelector).first().click({ timeout: 5000 });
    return await page.evaluate((prefix) => {
      const skip = new Set(["new", "bizfile", "duplicates", "upload"]);
      for (const link of document.querySelectorAll("main a[href]")) {
        const href = link.getAttribute("href") || "";
        if (!href.startsWith(prefix)) continue;
        const id = href.slice(prefix.length).split(/[/?#&]/)[0];
        if (id && !skip.has(id)) return id;
      }
      return "";
    }, linkPrefix);
  } catch {
    return "";
  }
}

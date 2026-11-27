import { readFile } from "node:fs/promises";
import { dirname } from "node:path";
import { pathToFileURL } from "node:url";
import { MOCK_FILE, NAV_TIMEOUT_MS } from "./constants.mjs";

// Loads the mockup with the standards-mode doctype, which the file lacks (it would render in quirks mode). A base tag keeps the
// file:// base for its assets. The view is the hash, which the mockup's own router reads after load.
export async function loadMockPage(page, hash) {
  const html = await readFile(MOCK_FILE, "utf8");
  const base = pathToFileURL(dirname(MOCK_FILE) + "/").href;
  const withDoctype = /^\s*<!doctype/i.test(html) ? html : "<!DOCTYPE html>\n" + html;
  const withBase = withDoctype.replace(/<head([^>]*)>/i, (tag) => tag + '<base href="' + base + '">');
  await page.setContent(withBase, { waitUntil: "load", timeout: NAV_TIMEOUT_MS });
  if (hash) await page.evaluate((h) => { window.location.hash = h; }, hash);
}

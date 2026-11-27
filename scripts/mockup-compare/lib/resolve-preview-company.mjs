import { BASE_URL, NAV_TIMEOUT_MS } from "./constants.mjs";
import { resolvedIds } from "../../lib/screens/resolved-ids.mjs";

const MAX_COMPANIES = 40;

// Finds, at run time, a company whose client link has open items (cards to sign or upload to), so the phone's item
// cards get captured. Reads the company ids from the Companies list and opens each preview in turn. Falls back to the
// first company when none has open items. Sets resolvedIds.previewCompany.
export async function resolvePreviewCompany(page) {
  resolvedIds.previewCompany = resolvedIds.company || "";
  try {
    await page.goto(BASE_URL + "/companies", { waitUntil: "networkidle", timeout: NAV_TIMEOUT_MS });
    const ids = await page.evaluate(() => {
      const seen = new Set();
      for (const link of document.querySelectorAll("main a[href^='/companies/']")) {
        const id = (link.getAttribute("href") || "").slice("/companies/".length).split(/[/?#&]/)[0];
        if (id && !["new", "bizfile", "duplicates", "upload"].includes(id)) seen.add(id);
      }
      return [...seen];
    });
    for (const id of ids.slice(0, MAX_COMPANIES)) {
      await page.goto(BASE_URL + "/preview?company=" + encodeURIComponent(id), { waitUntil: "networkidle", timeout: NAV_TIMEOUT_MS });
      if ((await page.locator(".phone .cl-card").count()) > 0) {
        resolvedIds.previewCompany = id;
        return;
      }
    }
  } catch {
    // Keep the first company.
  }
}

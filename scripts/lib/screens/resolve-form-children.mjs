import { BASE_URL, NAV_TIMEOUT_MS } from "./constants.mjs";
import { resolvedIds } from "./resolved-ids.mjs";

// Finds one saved response and one saved draft by opening each form's Responses and Drafts tabs and taking the first
// row link, so /documents/forms/[id]/responses/[rid] and /drafts/[did] use real ids. Different forms may hold each.
export async function resolveFormChildren(page) {
  resolvedIds.response = "";
  resolvedIds.draft = "";
  let formIds = [];
  try {
    await page.goto(BASE_URL + "/documents/forms", { waitUntil: "networkidle", timeout: NAV_TIMEOUT_MS });
    formIds = await page.evaluate(() =>
      [...new Set([...document.querySelectorAll("main a[href]")]
        .map((a) => (a.getAttribute("href") || "").match(/^\/documents\/forms\/([^/?#]+)$/)?.[1])
        .filter(Boolean))],
    );
  } catch {
    return;
  }
  for (const [key, tab, segment] of [["response", "responses", "responses"], ["draft", "drafts", "drafts"]]) {
    for (const formId of formIds) {
      if (resolvedIds[key]) break;
      try {
        await page.goto(BASE_URL + "/documents/forms/" + formId + "?tab=" + tab, { waitUntil: "networkidle", timeout: NAV_TIMEOUT_MS });
        const prefix = "/documents/forms/" + formId + "/" + segment + "/";
        resolvedIds[key] = await page.evaluate((p) => {
          const link = [...document.querySelectorAll("main a[href], main [data-href]")].find((a) => (a.getAttribute("href") || "").startsWith(p));
          return link ? (link.getAttribute("href") || "").slice(p.length).split(/[/?#]/)[0] : "";
        }, prefix);
        if (resolvedIds[key]) resolvedIds["form_" + key] = formId;
      } catch {
        // try the next form
      }
    }
  }
}

import { BASE_URL } from "./config.mjs";
import { check } from "./check.mjs";

// Clicks "Copy link" on the open document request and checks the toast. When BASE_URL is a plain-HTTP LAN address the page is
// not a secure context (no navigator.clipboard), so this proves the textarea fallback copies and the toast says so.
export async function checkCopyLink(page) {
  const host = new URL(BASE_URL).hostname;
  const lan = new URL(BASE_URL).protocol === "http:" && !["localhost", "127.0.0.1", "::1", "[::1]"].includes(host);
  const secure = await page.evaluate(() => window.isSecureContext);
  if (lan) check(secure === false, "the LAN address is an insecure context (got isSecureContext=" + secure + ")");
  await page.getByRole("button", { name: "Copy link" }).first().click();
  const toast = page.locator("#toasts .toast", { hasText: /Link copied|Press Ctrl C/ });
  await toast.first().waitFor({ timeout: 10000 });
  const text = await toast.first().innerText();
  check(/Link copied/.test(text), "the Copy link toast says the link was copied (got: " + text + ")");
  return lan ? "Copy link toast on insecure context " + BASE_URL : "Copy link toast";
}

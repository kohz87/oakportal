import { check } from "./check.mjs";

// Opens a signing link in a fresh browser session (no staff cookie) and signs with a typed name.
export async function signAsClient(browser, link, signerName) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    await page.goto(link, { waitUntil: "networkidle" });
    const agree = page.getByRole("button", { name: "I agree, continue" });
    if (await agree.count()) {
      await agree.click();
      await page.waitForLoadState("networkidle");
    }
    await page.getByRole("button", { name: "Type", exact: true }).click();
    await page.getByPlaceholder("Type your full name").fill(signerName);
    await page.getByRole("button", { name: "Sign", exact: true }).click();
    await page.getByText("All signatures are in").waitFor({ timeout: 30000 });
    const href = await page.getByRole("link", { name: "Check the certificate" }).getAttribute("href");
    check(/^\/verify\//.test(href || ""), "a certificate check link after signing");
  } finally {
    await context.close();
  }
}

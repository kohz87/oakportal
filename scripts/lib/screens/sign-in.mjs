import { BASE_URL, NAV_TIMEOUT_MS } from "./constants.mjs";

export async function signIn(page) {
  await page.goto(BASE_URL + "/login", { waitUntil: "domcontentloaded", timeout: NAV_TIMEOUT_MS });
  await page.fill("#email", process.env.CHECK_EMAIL);
  await page.fill("#password", process.env.CHECK_PASSWORD);
  await Promise.all([
    page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: NAV_TIMEOUT_MS }),
    page.click('button[type="submit"]'),
  ]);
}

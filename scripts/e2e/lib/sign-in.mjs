import { BASE_URL } from "./config.mjs";

export async function signIn(page) {
  const email = process.env.CHECK_EMAIL;
  const password = process.env.CHECK_PASSWORD;
  if (!email || !password) throw new Error("Set CHECK_EMAIL and CHECK_PASSWORD");
  await page.goto(BASE_URL + "/login", { waitUntil: "domcontentloaded" });
  await page.fill("#email", email);
  await page.fill("#password", password);
  await Promise.all([
    page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 30000 }),
    page.click('button[type="submit"]'),
  ]);
}

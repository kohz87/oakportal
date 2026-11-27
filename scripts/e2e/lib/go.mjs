import { BASE_URL } from "./config.mjs";

// Opens a staff path and waits for the page and its scripts to settle.
export async function go(page, path) {
  await page.goto(BASE_URL + path, { waitUntil: "networkidle" });
}

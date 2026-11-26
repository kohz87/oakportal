#!/usr/bin/env node
// Visits every screen at 1440, 768 and 390 px and reports layout and console problems.
// Usage: BASE_URL=http://localhost:3100 node scripts/check-screens.mjs [/path ...]
// Env: BASE_URL (default http://localhost:3100), OAK_CHROME (optional chromium binary),
//      CHECK_EMAIL and CHECK_PASSWORD (optional sign-in before the visits).
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import { checkWidth } from "./lib/screens/check-width.mjs";
import { BASE_URL, OUT_DIR, ROOT, WIDTHS } from "./lib/screens/constants.mjs";
import { firstLine } from "./lib/screens/first-line.mjs";

async function main() {
  const paths = process.argv.length > 2
    ? process.argv.slice(2)
    : JSON.parse(await readFile(join(ROOT, "scripts", "screen-paths.json"), "utf8"));
  const launchOptions = process.env.OAK_CHROME ? { executablePath: process.env.OAK_CHROME } : {};
  const browser = await chromium.launch(launchOptions);
  const failures = [];
  let checks = 0;
  try {
    for (const width of WIDTHS) checks += await checkWidth(browser, width, paths, failures);
  } finally {
    await browser.close();
  }
  const summary = {
    baseUrl: BASE_URL,
    widths: WIDTHS,
    paths: paths.length,
    checks,
    failed: failures.length,
    screenshots: OUT_DIR,
    failures,
  };
  console.log(JSON.stringify(summary, null, 2));
  process.exitCode = failures.length > 0 ? 1 : 0;
}

main().catch((err) => {
  console.error(JSON.stringify({ error: firstLine(err) }));
  process.exitCode = 1;
});

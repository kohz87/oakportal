#!/usr/bin/env node
// Visits every screen at 1440, 768 and 390 px and reports layout and console problems.
// Usage: BASE_URL=http://localhost:3100 node scripts/check-screens.mjs [/path ...]
// Also runs axe-core on every page: serious/critical violations fail, the rest are listed as axeWarnings (CHECK_AXE=0 skips).
// Env: BASE_URL (default http://localhost:3100), OAK_CHROME (optional chromium binary),
//      CHECK_EMAIL and CHECK_PASSWORD (optional sign-in before the visits),
//      PUBLIC_URL (public process; without it the public paths are skipped).
// screen-paths.json entries: "/path" or { "path", "signedOut": true, "public": true, "expectStatus": 404 }.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import { checkWidth } from "./lib/screens/check-width.mjs";
import { BASE_URL, OUT_DIR, ROOT, WIDTHS } from "./lib/screens/constants.mjs";
import { firstLine } from "./lib/screens/first-line.mjs";
import { normalizeEntry } from "./lib/screens/normalize-entry.mjs";

async function main() {
  const listed = process.argv.length > 2
    ? process.argv.slice(2)
    : JSON.parse(await readFile(join(ROOT, "scripts", "screen-paths.json"), "utf8"));
  // Public-surface paths are only reachable when PUBLIC_URL is set; otherwise they are skipped.
  const paths = listed.filter((entry) => !normalizeEntry(entry).public || process.env.PUBLIC_URL);
  const launchOptions = process.env.OAK_CHROME ? { executablePath: process.env.OAK_CHROME } : {};
  const browser = await chromium.launch(launchOptions);
  const failures = [];
  const warnings = [];
  let checks = 0;
  try {
    for (const width of WIDTHS) checks += await checkWidth(browser, width, paths, failures, warnings);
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
    axeWarnings: warnings,
  };
  console.log(JSON.stringify(summary, null, 2));
  process.exitCode = failures.length > 0 ? 1 : 0;
}

main().catch((err) => {
  console.error(JSON.stringify({ error: firstLine(err) }));
  process.exitCode = 1;
});

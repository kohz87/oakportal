#!/usr/bin/env node
// Visits every screen at 1440, 768 and 390 px and reports layout and console problems.
// Usage: BASE_URL=http://localhost:3100 node scripts/check-screens.mjs [/path ...]
// Env: BASE_URL (default http://localhost:3100), OAK_CHROME (optional chromium binary),
//      CHECK_EMAIL and CHECK_PASSWORD (optional sign-in before the visits).
import { mkdir, readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BASE_URL = (process.env.BASE_URL || "http://localhost:3100").replace(/\/+$/, "");
const WIDTHS = [1440, 768, 390];
const VIEWPORT_HEIGHT = 900;
const NAV_TIMEOUT_MS = 30000;
const OUT_DIR = join(ROOT, "tests", "output", "screens");

// Dynamic segments such as [id] are visited with the sample id "sample".
function concretePath(path) {
  return path.replace(/\[[^\]]+\]/g, "sample");
}

function screenshotFile(width, path) {
  const rel = concretePath(path).replace(/^\/+|\/+$/g, "") || "index";
  return join(OUT_DIR, String(width), rel + ".png");
}

function firstLine(err) {
  return String((err && err.message) || err).split("\n")[0];
}

// Runs inside the browser page. Returns the layout facts for the current screen.
function inspectPage() {
  const skip = ".spanel, .sp-body, .modal";
  const describe = (el) => {
    const cls = typeof el.className === "string" ? el.className.trim().split(/\s+/).filter(Boolean).join(".") : "";
    const text = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40);
    return el.tagName.toLowerCase() + (cls ? "." + cls : "") + ' "' + text + '"';
  };
  const root = document.documentElement;
  const squashed = [];
  for (const el of document.querySelectorAll(".pill, .btn")) {
    if (el.scrollWidth > el.clientWidth + 1) squashed.push(describe(el));
  }
  const scope = document.querySelector("main") || document.body;
  const scrollers = [];
  for (const el of scope.querySelectorAll("*")) {
    const overflowY = getComputedStyle(el).overflowY;
    const scrolls = overflowY === "auto" || overflowY === "scroll";
    if (scrolls && el.scrollHeight > el.clientHeight + 2 && !el.closest(skip)) scrollers.push(describe(el));
  }
  return {
    scrollWidth: root.scrollWidth,
    clientWidth: root.clientWidth,
    h1Count: document.querySelectorAll("h1").length,
    squashed: squashed.slice(0, 20),
    scrollers: scrollers.slice(0, 20),
  };
}

function problemsFor(info) {
  const problems = [];
  if (info.scrollWidth > info.clientWidth + 1) {
    problems.push("sideways scroll: scrollWidth " + info.scrollWidth + " > clientWidth " + info.clientWidth);
  }
  if (info.h1Count === 0) problems.push("no h1");
  for (const s of info.squashed) problems.push("squashed: " + s);
  for (const s of info.scrollers) problems.push("element scrolls on its own: " + s);
  return problems;
}

async function signIn(page) {
  await page.goto(BASE_URL + "/login", { waitUntil: "domcontentloaded", timeout: NAV_TIMEOUT_MS });
  await page.fill("#email", process.env.CHECK_EMAIL);
  await page.fill("#password", process.env.CHECK_PASSWORD);
  await Promise.all([
    page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: NAV_TIMEOUT_MS }),
    page.click('button[type="submit"]'),
  ]);
}

// Visits every path at one width. Returns the number of checks made.
async function checkWidth(browser, width, paths, failures) {
  const context = await browser.newContext({ viewport: { width, height: VIEWPORT_HEIGHT } });
  const page = await context.newPage();
  let consoleErrors = [];
  let pageErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => pageErrors.push(err.message));

  if (process.env.CHECK_EMAIL && process.env.CHECK_PASSWORD) {
    try {
      await signIn(page);
    } catch (err) {
      failures.push({ width, path: "/login", problems: ["sign-in failed: " + firstLine(err)] });
      await context.close();
      return 0;
    }
  }

  let checks = 0;
  for (const path of paths) {
    consoleErrors = [];
    pageErrors = [];
    const problems = [];
    try {
      const response = await page.goto(BASE_URL + concretePath(path), { waitUntil: "networkidle", timeout: NAV_TIMEOUT_MS });
      if (!response) problems.push("no response");
      else if (response.status() >= 400) problems.push("HTTP " + response.status());
      const info = await page.evaluate(inspectPage);
      problems.push(...problemsFor(info));
      const file = screenshotFile(width, path);
      await mkdir(dirname(file), { recursive: true });
      await page.screenshot({ path: file });
    } catch (err) {
      problems.push("navigation failed: " + firstLine(err));
    }
    for (const text of consoleErrors) problems.push("console error: " + text);
    for (const text of pageErrors) problems.push("page error: " + text);
    if (problems.length > 0) failures.push({ width, path, problems });
    checks++;
  }
  await context.close();
  return checks;
}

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

import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { BASE_URL, PUBLIC_URL, NAV_TIMEOUT_MS, VIEWPORT_HEIGHT } from "./constants.mjs";
import { concretePath } from "./concrete-path.mjs";
import { firstLine } from "./first-line.mjs";
import { inspectPage } from "./inspect-page.mjs";
import { problemsFor } from "./problems-for.mjs";
import { screenshotFile } from "./screenshot-file.mjs";
import { resolveIds } from "./resolve-ids.mjs";
import { skipUnresolvedPath } from "./skip-unresolved-path.mjs";
import { signIn } from "./sign-in.mjs";
import { runAxe } from "./run-axe.mjs";

// Visits the entries at one width in a fresh browser context, optionally signing in first. Returns the checks made.
export async function visit(browser, width, paths, failures, withSignIn, warnings = []) {
  const context = await browser.newContext({ viewport: { width, height: VIEWPORT_HEIGHT } });
  const page = await context.newPage();
  let consoleErrors = [];
  let pageErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => pageErrors.push(err.message));
  // Any server error (5xx) the page triggers, for the page itself or for the data it loads, fails the screen.
  let serverErrors = [];
  page.on("response", (res) => {
    if (res.status() >= 500) serverErrors.push("HTTP " + res.status() + " from " + new URL(res.url()).pathname);
  });

  if (withSignIn && !(process.env.CHECK_EMAIL && process.env.CHECK_PASSWORD)) {
    // Without credentials every signed-in screen would just show the login page and pass; refuse instead.
    failures.push({ width, path: "/login", problems: ["CHECK_EMAIL and CHECK_PASSWORD are not set, so the signed-in screens were not checked"] });
    await context.close();
    return 0;
  }
  if (withSignIn) {
    try {
      await signIn(page);
      await resolveIds(page);
    } catch (err) {
      failures.push({ width, path: "/login", problems: ["sign-in failed: " + firstLine(err)] });
      await context.close();
      return 0;
    }
  }

  let checks = 0;
  for (const { path, public: onPublic, expectStatus } of paths) {
    if (skipUnresolvedPath(path, withSignIn)) continue;
    consoleErrors = [];
    pageErrors = [];
    serverErrors = [];
    const problems = [];
    try {
      const response = await page.goto((onPublic ? PUBLIC_URL : BASE_URL) + concretePath(path), { waitUntil: "networkidle", timeout: NAV_TIMEOUT_MS });
      if (!response) problems.push("no response");
      else if (response.status() >= 400 && response.status() !== expectStatus) problems.push("HTTP " + response.status());
      const info = await page.evaluate(inspectPage);
      problems.push(...problemsFor(info, withSignIn));
      const file = screenshotFile(width, path);
      await mkdir(dirname(file), { recursive: true });
      await page.screenshot({ path: file });
      const axe = await runAxe(page);
      problems.push(...axe.failures);
      if (axe.warnings.length > 0) warnings.push({ width, path, warnings: axe.warnings });
    } catch (err) {
      problems.push("navigation failed: " + firstLine(err));
    }
    for (const text of serverErrors) problems.push(text);
    // A page that is meant to answer with an error status (expectStatus) logs that status as a console error; skip just that one.
    for (const text of consoleErrors) {
      if (expectStatus && text.includes("status of " + expectStatus)) continue;
      problems.push("console error: " + text);
    }
    for (const text of pageErrors) problems.push("page error: " + text);
    if (problems.length > 0) failures.push({ width, path, problems });
    checks++;
  }
  await context.close();
  return checks;
}

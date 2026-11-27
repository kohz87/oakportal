import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { NAV_TIMEOUT_MS } from "./constants.mjs";
import { firstLine } from "../../lib/screens/first-line.mjs";
import { runClicks } from "./run-clicks.mjs";

// Opens one side of a view, runs its clicks, reads styles when asked, saves a full-page screenshot, then runs the undo clicks.
export async function visitSide(page, url, spec) {
  try {
    await page.goto(url, { waitUntil: "load", timeout: NAV_TIMEOUT_MS });
    await page.waitForLoadState("networkidle", { timeout: NAV_TIMEOUT_MS }).catch(() => {});
    const notFound = await runClicks(page, spec.steps);
    await page.waitForTimeout(300);
    const styles = spec.readStyles ? await spec.readStyles(page) : null;
    await mkdir(dirname(spec.file), { recursive: true });
    await page.screenshot({ path: spec.file, fullPage: true });
    await runClicks(page, spec.undo);
    return { status: notFound ? "control not found: " + notFound : "ok", styles, shot: true };
  } catch (err) {
    return { status: "error: " + firstLine(err), styles: null, shot: false };
  }
}

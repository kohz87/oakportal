import { rm } from "node:fs/promises";
import type { Browser } from "puppeteer-core";
import { atMost } from "./at-most";

const CLOSE_MS = 5_000;

// Ends the browser, by force when it does not close, and removes what it downloaded.
export async function shutDownBrowser(browser: Browser | null, downloadDir: string): Promise<void> {
  const running = browser?.process();
  if (browser) await atMost(CLOSE_MS, browser.close());
  if (running && running.exitCode === null && running.signalCode === null) running.kill("SIGKILL");
  await rm(downloadDir, { recursive: true, force: true }).catch(() => undefined);
}

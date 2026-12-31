import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Browser } from "puppeteer-core";
import { logger } from "@/lib/log/logger";
import { atMost } from "./at-most";
import { launchBrowser } from "./launch-browser";
import { runSearch } from "./run-search";
import { SentrowebError } from "./sentroweb-error";
import type { SentrowebTab } from "./session-types";
import { shutDownBrowser } from "./shut-down-browser";
import { signIn } from "./sign-in";
import { signOut } from "./sign-out";
import { throwIfStopped } from "./throw-if-stopped";
import type { SentrowebSession, SentrowebSettings } from "./types";
import { unexpectedErrorKind } from "./unexpected-error-kind";
import { watchTraffic } from "./watch-traffic";

const STEP_MS = 30_000;
const RESULT_MS = 60_000;
const SIGN_OUT_MS = 10_000;

export interface OpenSentrowebOptions {
  signal?: AbortSignal;
  /** With fewer credits than this on the account it ends with INSUFFICIENT_CREDITS, before any search. */
  requiredCredits?: number;
  /** Gets the process number of the browser as soon as it runs. */
  onLaunched?: (pid: number | undefined) => void;
}

// Signs in to Sentroweb in a browser of its own, which keeps nothing afterwards, and works its pages as a person would. It never decides on a match, never opens the monitoring and never calls Sentroweb itself.
// Whoever opens a session closes it.
export async function openSentrowebSession(settings: SentrowebSettings, { signal, requiredCredits = 0, onLaunched }: OpenSentrowebOptions = {}): Promise<SentrowebSession> {
  throwIfStopped(signal);
  const stepMs = settings.timeouts?.stepMs ?? STEP_MS;
  const timeouts = { stepMs, resultMs: settings.timeouts?.resultMs ?? Math.max(stepMs, RESULT_MS) };
  const downloadDir = await mkdtemp(join(tmpdir(), "oakportal-sentroweb-"));
  let browser: Browser | null = null;
  try {
    browser = await launchBrowser();
    onLaunched?.(browser.process()?.pid);
    // The report gets a name of the browser's own: Sentroweb's holds the account number.
    const context = await browser.createBrowserContext({ downloadBehavior: { policy: "allowAndName", downloadPath: downloadDir } });
    const page = await context.newPage();
    page.setDefaultTimeout(stepMs);
    await page.setViewport({ width: 1400, height: 1000 });
    const tab: SentrowebTab = { settings, timeouts, browser, page, traffic: watchTraffic(page), downloadDir, signedInAgain: false, closed: false };
    const close = async () => {
      if (tab.closed) return;
      tab.closed = true;
      await atMost(SIGN_OUT_MS, signOut(tab));
      await shutDownBrowser(tab.browser, downloadDir);
    };
    try {
      const balance = await signIn(tab, signal);
      if (balance < requiredCredits) throw new SentrowebError("INSUFFICIENT_CREDITS");
      return { balance, search: (search, options) => runSearch(tab, search, options?.signal), close };
    } catch (error) {
      await atMost(SIGN_OUT_MS, signOut(tab));
      throw error;
    }
  } catch (error) {
    await shutDownBrowser(browser, downloadDir);
    if (error instanceof SentrowebError) throw error;
    logger.warn("Sentroweb: the browser failed before the first search", unexpectedErrorKind(error));
    throw new SentrowebError(browser ? "LAYOUT_CHANGED" : "UNEXPECTED_ERROR");
  }
}

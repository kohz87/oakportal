import { sleepMs } from "@/server/acra/sync/sleep-ms";
import { PATHS } from "./selectors";
import type { SentrowebTab } from "./session-types";

const LOAD_MS = 5_000;
const SETTLE_MS = 800;

// Loads the page afresh, so that a late answer can't make the old one search after we gave up. False when that did not work: then nothing is certain.
export async function quietPage({ page, settings }: SentrowebTab): Promise<boolean> {
  try {
    await page.goto(new URL(PATHS.search, settings.baseUrl).toString(), { waitUntil: "domcontentloaded", timeout: LOAD_MS });
    // A call sent just before reports itself a little later.
    await sleepMs(SETTLE_MS);
    return true;
  } catch {
    return false;
  }
}

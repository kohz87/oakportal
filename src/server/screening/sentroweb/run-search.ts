import { logger } from "@/lib/log/logger";
import { exportReport } from "./export-report";
import { fillForm } from "./fill-form";
import { openSearchForm } from "./open-search-form";
import { pressSearch } from "./press-search";
import { quietPage } from "./quiet-page";
import { runStep } from "./run-step";
import { SentrowebError } from "./sentroweb-error";
import type { SentrowebTab } from "./session-types";
import { sendableSearch } from "./sendable-search";
import type { SentrowebAnswer, SentrowebSearch } from "./types";
import { waitForTitles } from "./wait-for-titles";

// Makes one search, from an empty form to the report. Every failure says whether the search was sent or may have been. A search that was is never sent again, here or by whoever calls this.
export async function runSearch(tab: SentrowebTab, asked: SentrowebSearch, signal?: AbortSignal): Promise<SentrowebAnswer> {
  const { traffic } = tab;
  if (tab.closed) throw new SentrowebError("SESSION_EXPIRED");
  const search = sendableSearch(asked);
  await runStep(tab, "open-form", () => openSearchForm(tab, signal));
  Object.assign(traffic, { askedCost: false, cost: null, sentSearch: false, answer: null });
  try {
    await fillForm(tab, search, signal);
  } catch (error) {
    // The page asked for the cost or searched before we pressed anything: it is out of our hands, and counts as sent.
    const searchSubmitted = traffic.askedCost || traffic.sentSearch;
    if (searchSubmitted && !traffic.sentSearch) await quietPage(tab);
    throw new SentrowebError((error as SentrowebError).code, { searchSubmitted });
  }
  const credits = await pressSearch(tab, signal);
  logger.info("Sentroweb: search sent", { credits });
  try {
    const titles = await waitForTitles(tab, signal);
    let json: unknown = null;
    try {
      json = JSON.parse(traffic.answer?.body ?? "null");
    } catch {
      // An answer that can't be read is none: readSentrowebAnswer never takes that as clear.
    }
    return { json, titles, pdf: await exportReport(tab, signal), credits };
  } catch (error) {
    throw new SentrowebError(error instanceof SentrowebError ? error.code : "LAYOUT_CHANGED", { searchSubmitted: true, ...(credits === 0 ? { credits } : {}) });
  }
}

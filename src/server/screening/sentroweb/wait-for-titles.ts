import { sleepMs } from "@/server/acra/sync/sleep-ms";
import { RESULT_TITLE } from "./selectors";
import { SentrowebError } from "./sentroweb-error";
import type { SentrowebTab } from "./session-types";
import { waitFor } from "./wait-for";

const SETTLE_MS = 250;

// Waits for the answer to a search that was sent, and for the headings of the result on the page.
export async function waitForTitles({ page, traffic, timeouts }: SentrowebTab, signal?: AbortSignal): Promise<string[]> {
  const sent = { signal, searchSubmitted: true };
  const { status } = await waitFor(() => traffic.answer, { ...sent, ms: timeouts.resultMs, otherwise: "TIMEOUT" });
  if (status < 200 || status >= 300) throw new SentrowebError([401, 403].includes(status) ? "SESSION_EXPIRED" : "RESULT_MISMATCH", sent);
  const read = () => page.$$eval(RESULT_TITLE, (all) => all.map((one) => (one.textContent ?? "").replace(/\s+/g, " ").trim()));
  const first = await waitFor(() => read().then((titles) => titles.length > 0 && titles), { ...sent, ms: timeouts.stepMs, otherwise: "LAYOUT_CHANGED" });
  // The page may still be drawing the rest. A heading that was there is never thrown away.
  await sleepMs(SETTLE_MS);
  const titles = await read();
  return titles.length >= first.length ? titles : first;
}

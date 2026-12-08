import { GRAPH_RETRY_DEFAULT_WAIT_MS, GRAPH_RETRY_WAIT_CAP_MS } from "./graph-constants";

// An HTTP date as Graph sends it (IMF-fixdate): "Wed, 21 Oct 2026 07:28:00 GMT". Date.parse alone also accepts junk such as "1.5".
const HTTP_DATE = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} \d{2}:\d{2}:\d{2} GMT$/;

// How long to wait before the next try, in ms, or null when the wait would be longer than the cap (the caller then gives up instead of
// trying again too early). Retry-After is whole seconds or an HTTP date; without a usable one the wait doubles from one second.
// attempt is the number of the try that just failed (1, 2).
export function retryWaitOf(retryAfter: string | null, attempt: number, now: number): number | null {
  let wait = GRAPH_RETRY_DEFAULT_WAIT_MS * 2 ** (attempt - 1);
  const text = retryAfter?.trim() ?? "";
  if (/^\d+$/.test(text)) wait = Number(text) * 1000;
  else if (HTTP_DATE.test(text) && !Number.isNaN(Date.parse(text))) wait = Math.max(0, Date.parse(text) - now);
  return wait > GRAPH_RETRY_WAIT_CAP_MS ? null : wait;
}

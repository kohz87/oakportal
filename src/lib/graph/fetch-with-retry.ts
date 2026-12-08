import { GRAPH_MAX_ATTEMPTS } from "./graph-constants";
import { defaultSleep } from "./default-sleep";
import type { GraphTiming } from "./graph-timing";
import { retryWaitOf } from "./retry-wait-of";
import { retryStatusesOf } from "./retry-statuses-of";

export interface RetryOptions extends GraphTiming {
  /** The method of the call; it decides the default statuses. Default GET. */
  method?: string;
  /** Statuses that are tried again. Default: 429, 503 and 504 for GET, PUT and DELETE; 429 and 503 for POST and PATCH. [] never retries. */
  retryStatuses?: readonly number[];
}

/** What a caller that does not choose the method passes: the clock, the timeout and the statuses to retry. */
export type RetryTiming = Omit<RetryOptions, "method">;

// Runs one fetch up to three times. A throttled or unavailable answer is retried after Retry-After (at most 30 s); when Retry-After asks for
// more than 30 s the answer is returned at once, as a retry would be refused again. The last answer is returned as it is, so the caller
// decides what a failure means.
// https://learn.microsoft.com/en-us/graph/throttling
export async function fetchWithRetry(send: () => Promise<Response>, options: RetryOptions = {}): Promise<Response> {
  const sleep = options.sleep ?? defaultSleep;
  const now = options.now ?? Date.now;
  const statuses = options.retryStatuses ?? retryStatusesOf(options.method ?? "GET");
  for (let attempt = 1; ; attempt++) {
    const res = await send();
    if (attempt >= GRAPH_MAX_ATTEMPTS || !statuses.includes(res.status)) return res;
    const wait = retryWaitOf(res.headers.get("Retry-After"), attempt, now());
    if (wait === null) return res;
    await res.body?.cancel().catch(() => undefined);
    await sleep(wait);
  }
}

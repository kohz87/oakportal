import type { FakeReply } from "./fake-graph-types";

// A 429 (or another status such as 503) with Retry-After in seconds.
export function throttledReply(retryAfterSeconds: number | null, status = 429): FakeReply {
  return {
    status,
    json: { error: { code: "TooManyRequests", message: "Slow down." } },
    headers: retryAfterSeconds === null ? {} : { "Retry-After": String(retryAfterSeconds) },
  };
}

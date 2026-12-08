// A call that never got an answer: it ran out of time (AbortSignal.timeout gives a TimeoutError) or the connection failed (fetch rejects with a TypeError).
// Waiting may fix it, and it is not a bug, so it is said in words and not written to the error log.
export function isNetworkFailure(err: unknown): boolean {
  return (err instanceof TypeError && err.message.startsWith("fetch failed")) || (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError"));
}

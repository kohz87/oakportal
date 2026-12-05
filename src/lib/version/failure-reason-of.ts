// A short cause for the log: the network error code (ENOTFOUND, ECONNREFUSED), "timeout", or the error's own message.
// Only error codes and messages of our own making: a response body is never read into an error.
export function failureReasonOf(err: unknown): string {
  if (!(err instanceof Error)) return "unknown";
  const cause = err.cause;
  const code = typeof cause === "object" && cause !== null ? (cause as { code?: unknown }).code : undefined;
  if (typeof code === "string") return code;
  if (err.name === "AbortError" || err.name === "TimeoutError") return "timeout";
  return (cause instanceof Error ? cause.message : err.message).slice(0, 200);
}

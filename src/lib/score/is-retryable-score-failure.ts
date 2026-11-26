// Busy or temporarily unavailable answers can be tried again later.
export function isRetryableScoreFailure(status: number, code: string): boolean {
  return status === 429 || status === 503 || code === "trigger_busy" || code === "not_ready" || code === "rate_limited";
}

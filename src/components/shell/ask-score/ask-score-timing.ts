// How long the window keeps watching a question. Past STALE_MS the window stops guessing and says the question is still
// open in Score; the fast phase covers the first minutes, when most answers arrive. A failed load is retried after
// backoffMs[failures - 1] and given up after maxFailures in a row, so a dead session is not hit every few seconds.
export const ASK_SCORE_TIMING = {
  fastMs: 4_000,
  slowMs: 10_000,
  fastPhaseMs: 2 * 60_000,
  staleMs: 15 * 60_000,
  backoffMs: [4_000, 8_000, 16_000, 30_000],
  maxFailures: 5,
  // A reload that has not answered after this long counts as failed, so Refresh is never stuck waiting.
  loadTimeoutMs: 15_000,
} as const;

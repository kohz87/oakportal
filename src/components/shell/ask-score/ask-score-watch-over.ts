import { ASK_SCORE_TIMING } from "./ask-score-timing";

// Whether the window has stopped reloading for good: it has watched for 15 minutes, or the load failed five times in a
// row. One rule for the poller and for the status line, so a question never keeps saying "Thinking" with nothing coming.
export function askScoreWatchOver(watchedMs: number, failures: number): boolean {
  return watchedMs >= ASK_SCORE_TIMING.staleMs || failures >= ASK_SCORE_TIMING.maxFailures;
}

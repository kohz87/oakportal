import { STEP_BACKOFF_BASE_MS, STEP_BACKOFF_CAP_MS } from "./automation-run-constants";

// The wait before the next try of a step that has been tried `attempts` times: one minute, doubled each time, never more than an hour.
export function stepBackoffMs(attempts: number): number {
  return Math.min(STEP_BACKOFF_CAP_MS, STEP_BACKOFF_BASE_MS * 2 ** Math.max(0, attempts - 1));
}

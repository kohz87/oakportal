// Whether a run has gone too long with no progress: true once the limit has passed since the last sign of progress (a draft changing
// status). A long batch that keeps moving is never slow.
export function isSlowRun(input: { running: boolean; lastProgressAt: number; now: number; limitMs: number }): boolean {
  return input.running && input.now - input.lastProgressAt >= input.limitMs;
}

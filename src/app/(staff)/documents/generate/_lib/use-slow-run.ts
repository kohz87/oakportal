import { useEffect, useState } from "react";
import { isSlowRun } from "./is-slow-run";

// How long Generate may go with no progress before the page says it is taking longer than usual (the work itself is not cut off).
export const SLOW_RUN_MS = 60_000;

// True once a run has made no progress for the limit; any change in `progress` (a draft changing status) starts the count again, and it is
// false when nothing is running.
export function useSlowRun(running: boolean, progress: string, limitMs: number = SLOW_RUN_MS): boolean {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    setSlow(false);
    if (!running) return;
    const lastProgressAt = Date.now();
    const timer = setInterval(() => setSlow(isSlowRun({ running, lastProgressAt, now: Date.now(), limitMs })), 1000);
    return () => clearInterval(timer);
  }, [running, progress, limitMs]);
  return running && slow;
}

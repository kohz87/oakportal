import { askScorePollDelay, type AskScorePollDelayInput } from "./ask-score-poll-delay";

export interface AskScorePollInput extends Omit<AskScorePollDelayInput, "now" | "watchedMs"> {
  now: () => Date;
  watchedMs: () => number;
  /** document.visibilityState === "hidden" */
  isHidden: () => boolean;
  load: () => void;
  /** The document, for visibilitychange. */
  target: Pick<EventTarget, "addEventListener" | "removeEventListener">;
}

// Plans one reload for the turns the window shows now and returns a cancel function. A hidden tab never loads: the
// reload waits for the tab to show again. The caller plans again after each load, so there is never a queue of timers.
export function scheduleAskScorePoll({ turns, failures, now, watchedMs, isHidden, load, target }: AskScorePollInput): () => void {
  const delay = askScorePollDelay({ turns, failures, now: now(), watchedMs: watchedMs() });
  if (delay === null) return () => {};
  const onVisible = () => {
    if (isHidden()) return;
    target.removeEventListener("visibilitychange", onVisible);
    load();
  };
  const timer = setTimeout(() => {
    if (isHidden()) target.addEventListener("visibilitychange", onVisible);
    else load();
  }, delay);
  return () => {
    clearTimeout(timer);
    target.removeEventListener("visibilitychange", onVisible);
  };
}

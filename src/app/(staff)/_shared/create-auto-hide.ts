export const AUTO_HIDE_SECONDS = 30;

export interface AutoHideOptions {
  seconds: number;
  /** Called with the seconds left, once at the start and then every second. */
  onTick: (secondsLeft: number) => void;
  /** Called once when time runs out, the tab is hidden or hide() is called. */
  onHide: () => void;
  /** The document (or anything shaped like it): the reveal ends when the tab is hidden. */
  visibility: {
    hidden: boolean;
    addEventListener: (type: "visibilitychange", listener: () => void) => void;
    removeEventListener: (type: "visibilitychange", listener: () => void) => void;
  };
}

// The countdown behind a temporary reveal. start() begins it; it ends (and calls onHide) when the seconds run out, when the tab is
// hidden or on hide(). stop() ends it quietly, for when the component goes away.
export function createAutoHide(options: AutoHideOptions) {
  let timer: ReturnType<typeof setInterval> | null = null;
  let deadline = 0;
  const onVisibility = () => {
    if (options.visibility.hidden) hide();
  };
  const stop = () => {
    if (timer === null) return;
    clearInterval(timer);
    timer = null;
    options.visibility.removeEventListener("visibilitychange", onVisibility);
  };
  const hide = () => {
    if (timer === null) return;
    stop();
    options.onHide();
  };
  const start = () => {
    stop();
    deadline = Date.now() + options.seconds * 1000;
    options.onTick(options.seconds);
    // The time left is worked out from the deadline each second, so a throttled timer cannot stretch the 30 seconds.
    timer = setInterval(() => {
      const left = Math.ceil((deadline - Date.now()) / 1000);
      if (left <= 0) hide();
      else options.onTick(left);
    }, 1000);
    options.visibility.addEventListener("visibilitychange", onVisibility);
    if (options.visibility.hidden) hide();
  };
  return { start, hide, stop };
}

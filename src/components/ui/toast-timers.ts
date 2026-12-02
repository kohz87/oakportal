import { NOT_HELD, toastHoldStep, type ToastHold } from "./toast-hold";

// The clock behind the toasts: when each one is due to go, and how a hover or focus on its buttons holds it (see toastHoldStep).
// Kept apart from the component so the timing can be tested with fake timers. onExpire runs when a toast's time is up.
export function createToastTimers(onExpire: (id: number) => void) {
  const timers = new Map<number, ReturnType<typeof setTimeout>>();
  const holds = new Map<number, ToastHold>();
  const forget = (id: number) => {
    const timer = timers.get(id);
    if (timer !== undefined) clearTimeout(timer);
    timers.delete(id);
    holds.delete(id);
  };
  const countdown = (id: number, ms: number) => {
    const timer = timers.get(id);
    if (timer !== undefined) clearTimeout(timer);
    timers.set(id, setTimeout(() => onExpire(id), ms));
  };
  return {
    /** A toast has appeared and stays ms; a hold never makes it go sooner than that. */
    start(id: number, ms: number) {
      holds.set(id, { ...NOT_HELD, until: Date.now() + ms });
      countdown(id, ms);
    },
    /** The pointer or focus reaches (enter) or leaves (leave) a button of the toast. */
    hold(id: number, event: "enter" | "leave") {
      const step = toastHoldStep(holds.get(id) ?? NOT_HELD, event, Date.now());
      holds.set(id, step.state);
      if (step.delay !== null) countdown(id, step.delay);
    },
    forget,
    /** Stops every countdown (the provider is going away). */
    stopAll() {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
      holds.clear();
    },
  };
}

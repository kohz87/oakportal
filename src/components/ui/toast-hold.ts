// How long a toast stays, and how an action toast is held while its button is hovered or focused.
export const TOAST_MS = 3200;
// A toast with a button (Undo, Open) stays about 8 seconds.
export const TOAST_ACTION_MS = 8000;
// After the pointer and focus have both left the button, the toast stays this much longer.
export const TOAST_RELEASE_MS = 3200;
// A toast is never held longer than this, however long the pointer rests on it.
export const TOAST_HOLD_CAP_MS = 30000;

export interface ToastHold {
  /** Hovers and focuses on the toast's buttons that have not ended yet. */
  holds: number;
  /** When the toast was first held (null while it is not held). */
  heldSince: number | null;
  /** When the toast was due to go if never touched (set when it is shown). A hold never makes it go sooner than this. */
  until?: number;
}

export const NOT_HELD: ToastHold = { holds: 0, heldSince: null };

// One step of the hold: a hover or focus starts (enter) or ends (leave) on a button of the toast. delay is the time left before the toast goes,
// counted from now, or null when the countdown is left as it is. While held, the toast goes only when the cap runs out; when the last hold ends it
// stays a little longer (or goes at once if the cap has already run out).
export function toastHoldStep(state: ToastHold, event: "enter" | "leave", now: number): { state: ToastHold; delay: number | null } {
  if (event === "enter") {
    const heldSince = state.heldSince ?? now;
    return { state: { ...state, holds: state.holds + 1, heldSince }, delay: Math.max(0, heldSince + TOAST_HOLD_CAP_MS - now) };
  }
  const holds = Math.max(0, state.holds - 1);
  if (holds > 0) return { state: { ...state, holds }, delay: null };
  const capLeft = state.heldSince === null ? Infinity : Math.max(0, state.heldSince + TOAST_HOLD_CAP_MS - now);
  // After the last hold the toast stays a little longer, but never goes sooner than it would have if nobody had touched it
  // (a pointer that brushed over the button at second 2 must not cut an 8 second toast down to 5).
  const untouched = state.until === undefined ? 0 : Math.max(0, state.until - now);
  const next = state.until === undefined ? NOT_HELD : { ...NOT_HELD, until: state.until };
  return { state: next, delay: Math.min(Math.max(TOAST_RELEASE_MS, untouched), capLeft) };
}

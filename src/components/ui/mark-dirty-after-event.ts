// Tells a form's "dirty" flag to turn on, but only after the typing event has finished. A form listener runs before React's own
// listener, and React flushes a state change made there at once, which puts the old text back into a controlled box (the date
// box) and drops the first character typed. Waiting one tick lets React read what was typed first.
export function markDirtyAfterEvent(mark: () => void): void {
  setTimeout(mark, 0);
}

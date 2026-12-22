/** Most register searches that may run at once in one process. */
const MAX_SEARCHES_AT_ONCE = 3;

let running = 0;

// Takes one of the few search places, or null when all are taken. The caller must call the returned function once when its search ends.
export function takeNameCheckSlot(): (() => void) | null {
  if (running >= MAX_SEARCHES_AT_ONCE) return null;
  running += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    running -= 1;
  };
}

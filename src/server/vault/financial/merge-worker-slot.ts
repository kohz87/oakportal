import { ValidationError } from "@/lib/errors";

export const MERGE_QUEUE_WAIT_MS = 30_000;
export const MERGE_BUSY_MESSAGE = "Another merge is running. Try again in a minute, or upload the files separately.";

interface SlotState {
  busy: boolean;
  waiters: Array<() => void>;
}

// Waits for the single merge slot and returns its release function (safe to call more than once). Throws a busy message
// when the slot does not come free within waitMs. The slot is handed to the next waiter in arrival order.
export function acquireMergeSlot(waitMs: number = MERGE_QUEUE_WAIT_MS): Promise<() => void> {
  // One merge at a time for the whole process (a merge can use hundreds of MB). The state is kept on globalThis so every
  // module copy and every route bundle shares one queue.
  const holder = globalThis as unknown as Record<string, SlotState | undefined>;
  const state = (holder.__oakportalMergeSlot ??= { busy: false, waiters: [] });
  let done = false;
  const once = (): void => {
    if (done) return;
    done = true;
    const next = state.waiters.shift();
    if (next) next();
    else state.busy = false;
  };
  if (!state.busy) {
    state.busy = true;
    return Promise.resolve(once);
  }
  return new Promise((resolve, reject) => {
    const grant = (): void => {
      clearTimeout(timer);
      resolve(once);
    };
    const timer = setTimeout(() => {
      state.waiters.splice(state.waiters.indexOf(grant), 1);
      reject(new ValidationError(MERGE_BUSY_MESSAGE, { files: ["Merge is busy."] }));
    }, waitMs);
    state.waiters.push(grant);
  });
}


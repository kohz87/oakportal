import { TRAIL_STORAGE_PREFIX } from "./read-trail";
import { BACK_MARKER_PREFIX } from "./take-back-marker";
import { BACK_ARRIVAL_KEY } from "./write-back-arrival";

/** Forgets every Back trail in this browser tab (sign-out), so the next person to sign in here never sees where the last one was. */
export function clearTrails(): void {
  try {
    const keys: string[] = [];
    for (let index = 0; index < window.sessionStorage.length; index += 1) {
      const key = window.sessionStorage.key(index);
      if (key?.startsWith(TRAIL_STORAGE_PREFIX) || key?.startsWith(BACK_MARKER_PREFIX) || key === BACK_ARRIVAL_KEY) keys.push(key);
    }
    for (const key of keys) window.sessionStorage.removeItem(key);
  } catch {
    // Storage is not available: nothing was kept.
  }
}

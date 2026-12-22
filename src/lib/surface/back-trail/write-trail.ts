import { TRAIL_STORAGE_PREFIX } from "./read-trail";
import { TRAIL_LIMIT, type TrailEntry } from "./types";

/** Stores the trail for this tab and scope. A blocked or full storage is ignored: Back then falls back to the parent page. */
export function writeTrail(scope: string, trail: readonly TrailEntry[]): void {
  try {
    window.sessionStorage.setItem(TRAIL_STORAGE_PREFIX + scope, JSON.stringify(trail.slice(-TRAIL_LIMIT)));
  } catch {
    // Storage is not available: nothing is remembered.
  }
}

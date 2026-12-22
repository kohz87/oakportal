import { BACK_MARKER_PREFIX } from "./take-back-marker";
import type { BackMarker } from "./types";

/** Notes that Back was clicked, for the page that opens next. A blocked storage is ignored. */
export function writeBackMarker(scope: string, marker: BackMarker): void {
  try {
    window.sessionStorage.setItem(BACK_MARKER_PREFIX + scope, JSON.stringify(marker));
  } catch {
    // Storage is not available: the next page simply does not know it was reached by Back.
  }
}

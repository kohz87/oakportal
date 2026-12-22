import type { BackMarker } from "./types";

/** The session storage key prefix of the note a Back click leaves. */
export const BACK_MARKER_PREFIX = "oakportal.back.";

/** Reads and removes the note of a Back click, so it counts for one arrival only. Null when there is none. */
export function takeBackMarker(scope: string): BackMarker | null {
  try {
    const raw = window.sessionStorage.getItem(BACK_MARKER_PREFIX + scope);
    window.sessionStorage.removeItem(BACK_MARKER_PREFIX + scope);
    const { from, href, keyboard } = JSON.parse(raw ?? "null") as Record<string, unknown>;
    return typeof from === "string" && typeof href === "string" && href.startsWith("/") ? { from, href, ...(keyboard === true ? { keyboard } : {}) } : null;
  } catch {
    return null;
  }
}

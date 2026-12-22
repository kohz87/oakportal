import { TRAIL_LIMIT, type TrailEntry } from "./types";

/** The session storage key prefix; the key is this plus the person-and-workspace scope. */
export const TRAIL_STORAGE_PREFIX = "oakportal.trail.";

/** The stored trail for this tab and scope. Empty when storage is blocked or missing, and damaged entries are dropped. */
export function readTrail(scope: string): TrailEntry[] {
  try {
    const raw = window.sessionStorage.getItem(TRAIL_STORAGE_PREFIX + scope);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((e): e is TrailEntry => {
        if (typeof e !== "object" || e === null) return false;
        const { path, query, scroll } = e as Record<string, unknown>;
        return typeof path === "string" && typeof query === "string" && typeof scroll === "number" && Number.isFinite(scroll) && scroll >= 0;
      })
      .slice(-TRAIL_LIMIT);
  } catch {
    return [];
  }
}

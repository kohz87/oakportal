import { safeNextPath } from "@/lib/surface/safe-next-path";
import { isFormPage } from "./is-form-page";
import type { TrailEntry } from "./types";

/**
 * Where Back goes from `path`: the nearest address before it in the trail that is not a form page, was not opened from
 * `path`, and is a same-site path.
 * If `path` is not in the trail, the last address is used. Null when there is none.
 */
export function previousHref(trail: readonly TrailEntry[], path: string): string | null {
  const at = trail.findIndex((e) => e.path === path);
  const earlier = at >= 0 ? trail.slice(0, at) : trail;
  for (let i = earlier.length - 1; i >= 0; i--) {
    const entry = earlier[i];
    // A page whose ?back= names this one (a preview) was opened from here: going back to it would go round in a circle.
    if (!entry || isFormPage(entry.path) || new URLSearchParams(entry.query).get("back") === path) continue;
    const href = entry.query ? `${entry.path}?${entry.query}` : entry.path;
    if (safeNextPath(href) === href) return href;
  }
  return null;
}

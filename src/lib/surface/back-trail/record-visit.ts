import { isFormPage } from "./is-form-page";
import { TRAIL_LIMIT, type TrailEntry } from "./types";

/**
 * The trail after the person opens `visit`. A form page left on top is dropped first. An address already in the trail
 * cuts the trail back to it and takes the new query; any other address is added at the end. At most TRAIL_LIMIT are kept.
 */
export function recordVisit(trail: readonly TrailEntry[], visit: TrailEntry): TrailEntry[] {
  const top = trail[trail.length - 1];
  const base = top && isFormPage(top.path) ? trail.slice(0, -1) : [...trail];
  const at = base.findIndex((e) => e.path === visit.path);
  const next = at >= 0 ? [...base.slice(0, at), visit] : [...base, visit];
  return next.slice(-TRAIL_LIMIT);
}

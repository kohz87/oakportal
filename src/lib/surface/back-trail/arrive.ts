import { recordVisit } from "./record-visit";
import type { BackMarker, TrailEntry } from "./types";

/**
 * The trail after the person lands on `visit`. When a Back click led here (`marker`), the page it was clicked on and
 * everything after it leave the trail, so Back never bounces between two pages, and `scroll` is where the page had been
 * left (0 for any other way of arriving). A marker whose navigation was cancelled does not match and is ignored.
 * A page that has since been forgotten (a record that is gone) is no longer there to take out; the click still counts.
 */
export function arrive(trail: readonly TrailEntry[], visit: Omit<TrailEntry, "scroll">, marker: BackMarker | null): { trail: TrailEntry[]; scroll: number; byBack: boolean } {
  let byBack = false;
  const fromTop = trail[trail.length - 1]?.path === marker?.from;
  if (marker && (fromTop || !trail.some((e) => e.path === marker.from))) {
    const to = new URL(marker.href, "http://portal.invalid");
    byBack = to.pathname === visit.path && to.searchParams.toString() === visit.query;
  }
  const base = byBack && fromTop ? trail.slice(0, -1) : trail;
  const left = base.find((e) => e.path === visit.path);
  const scroll = byBack && left?.query === visit.query ? left.scroll : 0;
  return { trail: recordVisit(base, { ...visit, scroll }), scroll, byBack };
}

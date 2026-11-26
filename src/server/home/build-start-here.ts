import type { HomeItem } from "./home-item";
import type { HomeSources } from "./load-home-sources";
import { pickStartHere } from "./pick-start-here";

// The single most urgent item across the shared sources, or null when nothing is urgent.
export function buildStartHere(sources: HomeSources): HomeItem | null {
  return pickStartHere([
    ...sources.deadlines.items,
    ...sources.tasks.items,
    ...sources.envelopes.items,
    ...sources.proposals.items,
    ...sources.blockingCoverage,
    ...sources.requests.items,
  ]);
}

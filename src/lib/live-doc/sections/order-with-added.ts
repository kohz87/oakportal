import type { LiveState } from "../live-state-schema";
import { sectionGroups } from "./section-groups";

// The order of a document's sections with new ones (ids) at a place in its list, from 0. A text without sections is one that always prints, so it has a place too.
export function orderWithAdded(state: LiveState, ids: readonly string[], index: number): string[] {
  const groups = state.sectionOrder.length === 0 ? [["text-1"]] : sectionGroups(state);
  return groups.toSpliced(Math.min(index, groups.length), 0, [...ids]).flat();
}

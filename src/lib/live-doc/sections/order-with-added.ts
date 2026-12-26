import { chosenSections } from "../chosen-sections";
import type { LiveDocument } from "../live-document";
import { sectionGroups } from "./section-groups";

// The order of a document's sections with new ones (ids) at a place in its list, from 0. A text without sections is one that always prints, so it has a place too. numbered: one of them is a resolution. Those
// that were asked for at the end go where the template keeps its place for resolutions, when it has one: after the last there is, else under their headline.
export function orderWithAdded(live: LiveDocument, ids: readonly string[], index: number, numbered: boolean): string[] {
  const { state } = live;
  const groups = state.sectionOrder.length === 0 ? [["text-1"]] : sectionGroups(state);
  let place = Math.min(index, groups.length);
  if (numbered && place === groups.length && state.resolutionsUnder !== undefined) {
    const known = new Set(chosenSections(live).flatMap(({ attrs }) => (attrs.numbered || attrs.repeat === "resolutions" ? [attrs.id] : [])));
    const last = groups.findLastIndex((group) => group.some((id) => known.has(id)));
    place = (last < 0 ? groups.findIndex((group) => group.includes(state.resolutionsUnder!)) : last) + 1 || groups.length;
  }
  return groups.toSpliced(place, 0, [...ids]).flat();
}

import { isSectionNode } from "@/lib/templates/sections/is-section-node";
import type { LiveDocument } from "./live-document";
import { liveListName } from "./people/live-list-name";
import { typedResolutionCopies } from "./typed-resolution-copies";

// The document with the blank resolution as it stands in another reading of the same template (from): to clear it, or to have it back.
export function takeBlankResolution(live: LiveDocument, from: LiveDocument): LiveDocument {
  const copies = new Map(typedResolutionCopies(from).map((one) => [one.copy.attrs.id, one]));
  const mine = typedResolutionCopies(live).filter(({ copy }) => copies.has(copy.attrs.id));
  if (mine.length === 0) return live;
  const lists = new Set(mine.map(({ pattern }) => liveListName(pattern.attrs)!));
  return {
    doc: { ...live.doc, content: (live.doc.content ?? []).map((node) => (isSectionNode(node) && copies.get(node.attrs.id)?.copy) || node) },
    state: { ...live.state, people: Object.fromEntries(Object.entries(live.state.people).map(([list, people]) => [list, lists.has(list) ? from.state.people[list]! : people])) },
  };
}

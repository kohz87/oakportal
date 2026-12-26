import { nameWholeText } from "@/lib/templates/sections/name-whole-text";
import type { LiveDocument } from "../live-document";

// A document whose text has no sections yet, with all of it as the one section it is, so that others can stand beside it; isCut: as two, the second from its signatures on. As it is when it has some.
export function wrapWholeText(live: LiveDocument, isCut = false): LiveDocument {
  const { doc, state } = live;
  if (state.sectionOrder.length > 0) return live;
  const parts = nameWholeText(doc, isCut);
  if (parts.length === 0) return live;
  const ids = parts.map(({ attrs }) => attrs.id);
  return { doc: { ...doc, content: parts }, state: { ...state, sections: Object.fromEntries(ids.map((id) => [id, { on: true, by: "required", parked: null, pattern: null }])), sectionOrder: ids } };
}

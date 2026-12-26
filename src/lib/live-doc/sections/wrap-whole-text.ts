import { nameLooseText } from "@/lib/templates/sections/name-loose-text";
import type { LiveDocument } from "../live-document";

// A document whose text has no sections yet, with all of it as the one section it is, so that others can stand beside it. As it is when it has some.
export function wrapWholeText(live: LiveDocument): LiveDocument {
  const { doc, state } = live;
  if (state.sectionOrder.length > 0) return live;
  const [whole] = nameLooseText(doc);
  if (!whole) return live;
  return { doc: { ...doc, content: [whole] }, state: { ...state, sections: { [whole.attrs.id]: { on: true, by: "required", parked: null, pattern: null } }, sectionOrder: [whole.attrs.id] } };
}

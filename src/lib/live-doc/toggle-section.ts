import { isSectionNode } from "@/lib/templates/sections/is-section-node";
import type { LiveDocument } from "./live-document";
import type { SectionDecider } from "./live-state-schema";
import { sectionPlace } from "./section-place";

// Switches a section on or off. Off, its text goes to the state as it stands, with every edit; on, it comes back between the same neighbours.
// Nothing changes for a required section, for the last one in the text (a document needs some), and for one that is already so, except who
// decided it.
export function toggleSection(live: LiveDocument, id: string, on: boolean, by: Exclude<SectionDecider, "required">): LiveDocument {
  const { doc, state } = live;
  if (!Object.hasOwn(state.sections, id)) return live;
  const section = state.sections[id]!;
  const content = doc.content ?? [];
  const put = (next: typeof section, blocks = content): LiveDocument => ({ doc: blocks === content ? doc : { ...doc, content: blocks }, state: { ...state, sections: { ...state.sections, [id]: next } } });
  if (section.on === on) return section.by === "required" || section.by === by ? live : put({ ...section, by });
  if (!section.on) {
    const ids = content.map((node) => (isSectionNode(node) ? node.attrs.id : ""));
    return put({ on: true, by, parked: null, pattern: section.pattern }, content.toSpliced(sectionPlace(ids, state.sectionOrder, id), 0, section.parked));
  }
  const node = content.filter(isSectionNode).find((one) => one.attrs.id === id);
  if (!node || node.attrs.use === "required" || content.length === 1) return live;
  return put({ on: false, by, parked: node, pattern: section.pattern }, content.filter((one) => one !== node));
}

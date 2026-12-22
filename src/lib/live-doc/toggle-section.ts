import { isSectionNode } from "@/lib/templates/sections/is-section-node";
import type { LiveDocument } from "./live-document";
import type { LiveSection, SectionDecider } from "./live-state-schema";
import { copyOwner } from "./people/copy-owner";
import { sectionPlace } from "./section-place";

// Switches a section on or off. Off, its text goes to the state as it stands, with every edit; on, it comes back between the same neighbours. A
// repeated section takes everybody's copy with it; one copy alone cannot be switched. Nothing changes for a required section, for the last one in the text (a document needs
// some), and for one that is already so, except who decided it.
export function toggleSection(live: LiveDocument, id: string, on: boolean, by: Exclude<SectionDecider, "required">): LiveDocument {
  const { doc, state } = live;
  if (!Object.hasOwn(state.sections, id) || copyOwner(state, id)) return live;
  const section = state.sections[id]!;
  const pattern = section.pattern;
  if (section.by === "required" || (section.on === on && section.by === by)) return live;
  const copies = pattern ? state.sectionOrder.filter((one) => copyOwner(state, one)?.pattern.attrs.id === id) : [id];
  let content = doc.content ?? [];
  const sections: Record<string, LiveSection> = { ...state.sections };
  if (pattern) sections[id] = on ? { on, by, parked: null, pattern } : { on, by, parked: pattern, pattern };
  for (const one of copies) {
    const now = state.sections[one]!;
    if (now.on === on) sections[one] = { ...now, by };
    else if (!now.on) {
      const ids = content.map((node) => (isSectionNode(node) ? node.attrs.id : ""));
      content = content.toSpliced(sectionPlace(ids, state.sectionOrder, one), 0, now.parked);
      sections[one] = { on: true, by, parked: null, pattern: null };
    } else {
      const node = content.filter(isSectionNode).find((there) => there.attrs.id === one);
      if (!node || node.attrs.use === "required") return live;
      content = content.filter((there) => there !== node);
      sections[one] = { on: false, by, parked: node, pattern: null };
    }
  }
  if (content.length === 0) return live;
  return { doc: section.on === on || copies.length === 0 ? doc : { ...doc, content }, state: { ...state, sections } };
}

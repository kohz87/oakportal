import { cutAtSignatures } from "@/lib/templates/sections/cut-at-signatures";
import { SIGNED_TEXT_ID } from "@/lib/templates/sections/signed-text-id";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { holdsSignPlace } from "@/lib/templates/signatures/holds-sign-place";
import { chosenSections } from "../chosen-sections";
import type { LiveDocument } from "../live-document";
import { textSectionAttrs } from "../text-section-attrs";
import { sectionGroups } from "./section-groups";

// The order of a document's sections with new ones (ids) at a place in its list, from 0. A text without sections is one that always prints, so it has a place too. numbered: one of them is a resolution. Those
// that were asked for at the end go after the last there is, else under the headline of the place the template keeps for them, else above the first signature block. Wherever they were asked for, they never go
// under a signature block with no numbered section after it: people sign below what they resolve. A text without sections is cut in two there (name-whole-text.ts).
export function orderWithAdded(live: LiveDocument, ids: readonly string[], index: number, numbered: boolean): string[] {
  const { doc, state } = live;
  if (state.sectionOrder.length === 0) return ["text-1"].toSpliced(index, 0, ...ids).concat(numbered && index > 0 && cutAtSignatures(doc.content ?? []) !== null ? [SIGNED_TEXT_ID] : []);
  const groups = sectionGroups(state, textSectionAttrs(doc));
  let place = Math.min(index, groups.length);
  if (numbered) {
    const nodes = new Map(chosenSections(live).map((node) => [node.attrs.id, node]));
    const has = (is: (node: SectionNode) => boolean) => (group: string[]) => group.some((id) => nodes.has(id) && is(nodes.get(id)!));
    const last = groups.findLastIndex(has(({ attrs }) => attrs.numbered || attrs.repeat === "resolutions"));
    const signed = groups.findIndex((group, at) => at >= last && has(holdsSignPlace)(group));
    const end = signed < 0 ? groups.length : signed;
    if (place === groups.length || place > end) {
      const above = last < 0 ? groups.findIndex((group) => group.includes(state.resolutionsUnder ?? "")) : last;
      place = above < 0 ? end : Math.min(above + 1, end);
    }
  }
  return groups.toSpliced(place, 0, [...ids]).flat();
}

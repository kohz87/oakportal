import { isResolutionSection } from "@/lib/templates/resolutions/is-resolution-section";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { headIds } from "@/lib/templates/sections/parts/head-ids";
import type { LiveState } from "../live-state-schema";
import { baseSectionAttrs } from "./base-section-attrs";
import { baseSectionIds } from "./base-section-ids";

// The sections of a document as somebody moves and switches them: each by itself, but a numbered heading is one with what stands under it (parts/head-ids.ts), and a resolution given for the document with
// the lists and conditions of its text, which are sections after it (compose-resolutions.ts). The first id of a group is its name. inText: the settings of the sections in its text.
export function sectionGroups(state: LiveState, inText: readonly SectionAttrs[]): string[][] {
  const groups: string[][] = [];
  const heads = headIds(baseSectionAttrs(state, inText));
  for (const id of baseSectionIds(state)) {
    const above = heads.get(id) ?? id;
    const head = above !== id ? groups.find(([first]) => first === above) : isResolutionSection(id) ? groups.find(([first]) => isResolutionSection(first!) && id.startsWith(first + "-") && /^-\d+$/.test(id.slice(first!.length))) : undefined;
    const last = groups.at(-1);
    if (head) head.push(id);
    // The empty line that keeps the list of the last one apart from what follows.
    else if (/^res\d*-end$/.test(id) && last) last.push(id);
    else groups.push([id]);
  }
  return groups;
}

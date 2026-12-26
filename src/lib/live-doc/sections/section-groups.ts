import { isResolutionSection } from "@/lib/templates/resolutions/is-resolution-section";
import type { LiveState } from "../live-state-schema";
import { baseSectionIds } from "./base-section-ids";

// The sections of a document as somebody moves and switches them: each by itself, but a resolution given for the document is one with the lists and conditions of its text, which are sections after it
// (compose-resolutions.ts). The first id of a group is its name.
export function sectionGroups(state: LiveState): string[][] {
  const groups: string[][] = [];
  for (const id of baseSectionIds(state)) {
    const head = isResolutionSection(id) ? groups.find(([first]) => isResolutionSection(first!) && id.startsWith(first + "-") && /^-\d+$/.test(id.slice(first!.length))) : undefined;
    const last = groups.at(-1);
    if (head) head.push(id);
    // The empty line that keeps the list of the last one apart from what follows.
    else if (/^res\d*-end$/.test(id) && last) last.push(id);
    else groups.push([id]);
  }
  return groups;
}

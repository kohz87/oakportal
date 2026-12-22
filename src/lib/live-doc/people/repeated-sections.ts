import type { LiveState } from "@/lib/live-doc/live-state-schema";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { liveListName } from "./live-list-name";

// The patterns of the repeated sections that print the list, in the order of the document.
export function repeatedSections(state: LiveState, list: string): SectionNode[] {
  return state.sectionOrder.flatMap((id) => {
    const pattern = state.sections[id]?.pattern;
    return pattern && liveListName(pattern.attrs) === list ? [pattern] : [];
  });
}

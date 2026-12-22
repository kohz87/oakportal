import type { LivePerson, LiveState } from "@/lib/live-doc/live-state-schema";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { personCopyId } from "./person-copy-id";
import { repeatedSections } from "./repeated-sections";

// Whose copy a section of the document is, and of which repeated section; null for a section that is nobody's copy. Printing needs it to fill in
// the person (livePersonRow) and to key their signature block (signPlace with the pattern's section and the person's row).
export function copyOwner(state: LiveState, sectionId: string): { list: string; person: LivePerson; pattern: SectionNode } | null {
  for (const [list, people] of Object.entries(state.people)) {
    for (const pattern of repeatedSections(state, list)) {
      const person = people.find((one) => personCopyId(pattern.attrs.id, one.key) === sectionId);
      if (person) return { list, person, pattern };
    }
  }
  return null;
}

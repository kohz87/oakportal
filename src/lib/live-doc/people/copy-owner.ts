import type { LivePerson, LiveState } from "@/lib/live-doc/live-state-schema";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { personCopyId } from "./person-copy-id";
import { repeatedSections } from "./repeated-sections";

export type CopyOwner = { list: string; person: LivePerson; pattern: SectionNode };

const seen = new WeakMap<LiveState, Map<string, CopyOwner>>();

// Whose copy a section of the document is, and of which repeated section; null for a section that is nobody's copy. A state never changes
// (each edit makes a new one), so its owners are worked out once.
export function copyOwner(state: LiveState, sectionId: string): CopyOwner | null {
  let owners = seen.get(state);
  if (!owners) {
    owners = new Map(
      Object.entries(state.people).flatMap(([list, people]) =>
        repeatedSections(state, list).flatMap((pattern) => people.map((person) => [personCopyId(pattern.attrs.id, person.key), { list, person, pattern }] as const)),
      ),
    );
    seen.set(state, owners);
  }
  return owners.get(sectionId) ?? null;
}

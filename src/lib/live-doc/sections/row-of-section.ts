import type { LiveState } from "../live-state-schema";
import { copyOwner } from "../people/copy-owner";
import { sectionGroups } from "./section-groups";

// The row of the list a section of the text belongs to: a person's copy to the section it is a copy of, and a part of a resolution to its resolution. Null for one the document does not have.
export function rowOfSection(state: LiveState, id: string): string | null {
  const base = copyOwner(state, id)?.pattern.attrs.id ?? id;
  return sectionGroups(state).find((group) => group.includes(base))?.[0] ?? null;
}

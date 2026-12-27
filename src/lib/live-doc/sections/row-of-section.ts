import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { LiveState } from "../live-state-schema";
import { copyOwner } from "../people/copy-owner";
import { sectionGroups } from "./section-groups";

// The row of the list a section of the text belongs to: a person's copy to the section it is a copy of, and a part of a resolution to its resolution. Null for one the document does not have. inText: as for sectionGroups.
export function rowOfSection(state: LiveState, inText: readonly SectionAttrs[], id: string): string | null {
  const base = copyOwner(state, id)?.pattern.attrs.id ?? id;
  return sectionGroups(state, inText).find((group) => group.includes(base))?.[0] ?? null;
}

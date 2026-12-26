import type { LiveState } from "../live-state-schema";
import { copyOwner } from "../people/copy-owner";

// The sections of a document in its order, on or off, without each person's copy: a repeated section is one of them.
export function baseSectionIds(state: LiveState): string[] {
  return state.sectionOrder.filter((id) => copyOwner(state, id) === null);
}

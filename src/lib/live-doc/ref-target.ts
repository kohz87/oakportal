import type { LiveState } from "./live-state-schema";
import { copyOwner } from "./people/copy-owner";

// The section that references to this one name: a repeated section for each person's copy of it, else itself.
export function refTarget(state: LiveState, sectionId: string): string {
  return copyOwner(state, sectionId)?.pattern.attrs.id ?? sectionId;
}

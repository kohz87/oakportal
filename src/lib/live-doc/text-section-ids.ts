import type { LiveState } from "./live-state-schema";

// The sections whose text the document prints, in order: those that are on. A repeated section itself is not in the text, its copies are.
export function textSectionIds(state: LiveState): string[] {
  return state.sectionOrder.filter((id) => state.sections[id]?.on && state.sections[id].pattern === null);
}

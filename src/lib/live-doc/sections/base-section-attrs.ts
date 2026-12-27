import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { LiveState } from "../live-state-schema";
import { baseSectionIds } from "./base-section-ids";

// The settings of a document's sections in its order, without each person's copy. inText: the settings of those in its text; the state has the others.
export function baseSectionAttrs(state: LiveState, inText: readonly SectionAttrs[]): SectionAttrs[] {
  const there = new Map(inText.map((attrs) => [attrs.id, attrs]));
  return baseSectionIds(state).flatMap((id) => state.sections[id]!.pattern?.attrs ?? state.sections[id]!.parked?.attrs ?? there.get(id) ?? []);
}

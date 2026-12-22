import { listRefs } from "@/lib/templates/sections/list-refs";
import type { LiveDocument } from "./live-document";
import { refTarget } from "./ref-target";
import { textSectionIds } from "./text-section-ids";

// How many references of the text name a section that prints nothing: one that is off, or that is there for nobody.
export function countDeadRefs({ doc, state }: LiveDocument): number {
  const there = new Set(textSectionIds(state).map((id) => refTarget(state, id)));
  return listRefs(doc).filter((id) => !there.has(id)).length;
}

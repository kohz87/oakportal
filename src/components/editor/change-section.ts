import type { EditorState, Transaction } from "@tiptap/pm/state";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { pieceRanges } from "./piece-ranges";
import { sectionStep } from "./section-step";
import { SECTION_VIEW } from "./section-view";

// Changes settings of a section of the list. One that is switched off leaves the paper, so it is not chosen any more. Null when it is not there.
export function changeSection(state: EditorState, id: string, changes: Partial<Omit<SectionAttrs, "id">>): Transaction | null {
  const piece = pieceRanges(state.doc).find((one) => one.attrs?.id === id);
  if (!piece) return null;
  const tr = Object.entries(changes).reduce((all, [name, value]) => all.setNodeAttribute(piece.from, name, value), state.tr);
  const chosen = SECTION_VIEW.getState(state)?.chosen ?? null;
  return sectionStep(tr, changes.use === "off" && chosen === id ? null : chosen);
}

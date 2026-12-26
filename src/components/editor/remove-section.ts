import type { EditorState, Transaction } from "@tiptap/pm/state";
import { pieceRanges } from "./piece-ranges";
import { sectionStep } from "./section-step";
import { SECTION_VIEW } from "./section-view";

// Takes a section out with its text. The last one leaves an empty template. Null when it is not there.
export function removeSection(state: EditorState, id: string): Transaction | null {
  const pieces = pieceRanges(state.doc);
  const piece = pieces.find((one) => one.attrs?.id === id);
  if (!piece) return null;
  const tr = pieces.length === 1 ? state.tr.replaceWith(piece.from, piece.to, state.schema.nodes.paragraph!.create()) : state.tr.delete(piece.from, piece.to);
  const chosen = SECTION_VIEW.getState(state)?.chosen ?? null;
  return sectionStep(tr, chosen === id ? null : chosen);
}

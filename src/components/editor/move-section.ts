import type { EditorState, Transaction } from "@tiptap/pm/state";
import { pieceRanges } from "./piece-ranges";
import { sectionStep } from "./section-step";
import { SECTION_VIEW } from "./section-view";

// Moves a section to another place of the list, counted from 0 as the list is after it. Null when it is there already.
export function moveSection(state: EditorState, id: string, index: number): Transaction | null {
  const pieces = pieceRanges(state.doc);
  const was = pieces.findIndex((one) => one.attrs?.id === id);
  const piece = pieces[was];
  if (!piece || index === was || index < 0 || index >= pieces.length) return null;
  const moved = state.doc.slice(piece.from, piece.to).content;
  // Taken out first, so the place to put it is counted without it.
  const tr = state.tr.delete(piece.from, piece.to);
  const target = index < was ? pieces[index]!.from : pieces[index]!.to;
  tr.insert(tr.mapping.map(target), moved);
  return sectionStep(tr, SECTION_VIEW.getState(state)?.chosen ?? null);
}

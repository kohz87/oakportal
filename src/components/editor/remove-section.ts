import type { EditorState, Transaction } from "@tiptap/pm/state";
import { pieceRanges } from "./piece-ranges";
import { pieceRows } from "./piece-rows";
import { sectionStep } from "./section-step";
import { SECTION_VIEW } from "./section-view";

// Takes a section out with its text and what stands under its heading. The last one leaves an empty template. Null when it is not there.
export function removeSection(state: EditorState, id: string): Transaction | null {
  const row = pieceRows(state.doc).find(([head]) => head.attrs.id === id);
  if (!row) return null;
  const tr = state.tr;
  if (pieceRanges(state.doc).length === row.length) tr.replaceWith(0, state.doc.content.size, state.schema.nodes.paragraph!.create());
  else for (const { from, to } of [...row].sort((a, b) => b.from - a.from)) tr.delete(from, to);
  const chosen = SECTION_VIEW.getState(state)?.chosen ?? null;
  return sectionStep(tr, chosen === id ? null : chosen);
}

import type { EditorState } from "@tiptap/pm/state";
import { linkLines } from "./link-lines";
import { ownLineIn } from "./own-line-in";
import { pieceRows } from "./piece-rows";
import { SECTION_VIEW } from "./section-view";

// Whether what the toolbar does now lands in text the person is at. "linked": the chosen section only has wording of the library; "none": nothing is chosen, so the cursor is nowhere to be seen. A text
// without anything in it has one place only.
export function typingPlace(state: EditorState): "text" | "linked" | "none" {
  const chosen = SECTION_VIEW.getState(state)?.chosen ?? null;
  const { from, to, empty } = state.selection;
  if (chosen === null) return empty && (state.doc.textContent.trim() !== "" || pieceRows(state.doc).length > 0) ? "none" : "text";
  const row = pieceRows(state.doc).find(([head]) => head.attrs.id === chosen);
  if (!row || row.every((piece) => ownLineIn(state.doc, piece) === null)) return "linked";
  return from > row[0].from && to < row.at(-1)!.to && !linkLines(state.doc).some((line) => from >= line.from && to <= line.to) ? "text" : "linked";
}

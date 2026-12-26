import type { EditorState } from "@tiptap/pm/state";
import { linkLines } from "./link-lines";
import { ownLineIn } from "./own-line-in";
import { pieceRanges } from "./piece-ranges";
import { SECTION_VIEW } from "./section-view";

// Whether what the toolbar does now lands in text the person is at. "linked": the chosen section only has wording of the library; "none": nothing is chosen, so the cursor is nowhere to be seen.
export function typingPlace(state: EditorState): "text" | "linked" | "none" {
  const chosen = SECTION_VIEW.getState(state)?.chosen ?? null;
  const { from, to, empty } = state.selection;
  if (chosen === null) return empty ? "none" : "text";
  const piece = pieceRanges(state.doc).find((one) => one.attrs?.id === chosen);
  if (!piece || ownLineIn(state.doc, piece) === null) return "linked";
  return from > piece.from && to < piece.to && !linkLines(state.doc).some((line) => from >= line.from && to <= line.to) ? "text" : "linked";
}

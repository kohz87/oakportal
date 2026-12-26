import { TextSelection } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { chooseSection } from "./choose-section";
import { linkLines } from "./link-lines";
import { pieceRanges } from "./piece-ranges";

// A press on the empty paper under the text goes on writing at the end of the last section that shows, as in Word. When its last words follow the library it is only chosen. Answers whether it was such a press.
export function pressBelowText(view: EditorView, event: MouseEvent): boolean {
  const { doc, selection } = view.state;
  // The end of a drag over words lands here too: those stay selected.
  if (event.target !== view.dom || (selection instanceof TextSelection && !selection.empty)) return false;
  const last = pieceRanges(doc).findLast((one) => ((view.nodeDOM(one.from) as HTMLElement | null)?.getBoundingClientRect?.().height ?? 0) > 0);
  if (!last?.attrs || event.clientY <= (view.nodeDOM(last.from) as HTMLElement).getBoundingClientRect().bottom) return false;
  const isLinked = linkLines(doc).some((line) => line.to === last.to - 1);
  view.dispatch(isLinked ? chooseSection(view.state, last.attrs.id) : view.state.tr.setSelection(TextSelection.near(doc.resolve(last.to - 1), -1)));
  view.focus();
  return true;
}

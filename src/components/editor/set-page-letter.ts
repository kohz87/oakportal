import type { Editor } from "@tiptap/core";
import { ownPageLetter } from "@/lib/templates/letter/own-page-letter";
import type { PageLetter } from "@/lib/templates/letter/page-letter";

// Sets the font and spacing of the whole template, as one step for Undo. The cursor stays where it is.
export function setPageLetter(editor: Editor, letter: PageLetter): void {
  editor.view.dispatch(editor.state.tr.setDocAttribute("page", ownPageLetter(letter)));
}

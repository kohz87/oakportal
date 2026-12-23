import type { Editor } from "@tiptap/core";
import type { FontKey } from "@/lib/templates/letter/document-fonts";

// Gives the selected words, or what is typed next, a font or a size in points; null takes it away, so they follow the page again. One step for Undo.
// The keyboard stays where it is: whoever steps through a list has not finished yet.
export function setLetter(editor: Editor, letter: { font: FontKey | null } | { sizePt: number | null }): void {
  const attrs = "font" in letter ? { fontFamily: letter.font } : { fontSize: letter.sizePt === null ? null : letter.sizePt + "pt" };
  editor.chain().setMark("textStyle", attrs).removeEmptyTextStyle().run();
}

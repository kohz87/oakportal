"use client";

import type { Editor } from "@tiptap/react";
import type { PageLetter } from "@/lib/templates/letter/page-letter";
import { FontSelect } from "./FontSelect";
import { selectionLetter } from "./selection-letter";
import { setLetter } from "./set-letter";
import { FieldLookMenu } from "./FieldLookMenu";
import { SizeBox } from "./SizeBox";
import { SpacingMenu } from "./SpacingMenu";

// The font and size of the selected words, the spacing of their paragraphs and how a field prints, in the toolbar of every document editor. Once chosen, the keyboard is back in the text.
export function LetterControls({ editor, page }: { editor: Editor; page?: PageLetter }) {
  const { font, sizePt } = selectionLetter(editor.state, page);
  const toText = () => void editor.commands.focus();
  return (
    <>
      <FontSelect label="Font" value={font} clearable onPick={(picked) => setLetter(editor, { font: picked })} onDone={toText} />
      <SizeBox label="Font size" value={sizePt} clearable onPick={(picked) => setLetter(editor, { sizePt: picked })} onDone={toText} />
      <SpacingMenu editor={editor} />
      <FieldLookMenu editor={editor} />
    </>
  );
}

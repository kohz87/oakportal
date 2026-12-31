import type { Editor } from "@tiptap/react";
import { indentParagraphs } from "./indent-paragraphs";
import { ToolbarButton } from "./ToolbarButton";

const WAYS = [["less", "Indent less", "["], ["more", "Indent more", "]"]] as const;

// Moves whole paragraphs out and in, for every toolbar; the keys for it stand in the tooltip (indent-keys.ts).
export function IndentButtons({ editor }: { editor: Editor }) {
  return WAYS.map(([way, words, key]) => (
    <ToolbarButton
      key={way}
      label={words + " (Ctrl+" + key + ")"}
      name={words}
      onClick={() => {
        editor.commands.focus();
        indentParagraphs(editor, way);
      }}
    >
      {words}
    </ToolbarButton>
  ));
}

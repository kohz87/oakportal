import type { Editor } from "@tiptap/react";
import { indentParagraphs } from "./indent-paragraphs";
import { ToolbarButton } from "./ToolbarButton";

// The last is the arrow of its picture, between the lines of a text.
const WAYS = [["less", "Indent less", "[", "M6 5.5 3.5 8 6 10.5"], ["more", "Indent more", "]", "M3.5 5.5 6 8l-2.5 2.5"]] as const;

// Moves whole paragraphs out and in, for every toolbar; the keys for it stand in the tooltip (indent-keys.ts). Where a toolbar has little room they are pictures (.tpl-indent-picture in templates.css).
export function IndentButtons({ editor }: { editor: Editor }) {
  return WAYS.map(([way, words, key, arrow]) => (
    <ToolbarButton
      key={way}
      label={words + " (Ctrl+" + key + ")"}
      name={words}
      onClick={() => {
        editor.commands.focus();
        indentParagraphs(editor, way);
      }}
    >
      <span className="tpl-indent-words">{words}</span>
      <svg className="tpl-indent-picture" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={"M2.5 3h11M8.5 6.4h5M8.5 9.6h5M2.5 13h11" + arrow} />
      </svg>
    </ToolbarButton>
  ));
}

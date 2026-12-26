"use client";

import type { Editor } from "@tiptap/react";
import { ToolbarButton } from "./ToolbarButton";

// Bold, italic and underline.
export function InlineStyleButtons({ editor }: { editor: Editor }) {
  return (
    <span className="tpl-group">
      <ToolbarButton label="Bold" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}>
        <b>B</b>
      </ToolbarButton>
      <ToolbarButton label="Italic" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}>
        <i>I</i>
      </ToolbarButton>
      <ToolbarButton label="Underline" active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()}>
        <u>U</u>
      </ToolbarButton>
    </span>
  );
}

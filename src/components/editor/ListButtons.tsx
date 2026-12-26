"use client";

import type { Editor } from "@tiptap/react";
import { ToolbarButton } from "./ToolbarButton";

// A list with bullets, and one with numbers.
export function ListButtons({ editor }: { editor: Editor }) {
  return (
    <span className="tpl-group">
      <ToolbarButton label="Bulleted list" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}>
        • List
      </ToolbarButton>
      <ToolbarButton label="Numbered list" name="1. List, numbered" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
        1. List
      </ToolbarButton>
    </span>
  );
}

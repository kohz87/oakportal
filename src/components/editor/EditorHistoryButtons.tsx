"use client";

import type { Editor } from "@tiptap/react";
import { ToolbarButton } from "./ToolbarButton";

// Undo and Redo for the document editor. Each is greyed out when there is nothing to undo or redo.
export function EditorHistoryButtons({ editor }: { editor: Editor }) {
  const can = editor.can();
  return (
    <>
      <ToolbarButton label="Undo" disabled={!can.undo()} onClick={() => editor.chain().focus().undo().run()}>
        Undo
      </ToolbarButton>
      <ToolbarButton label="Redo" disabled={!can.redo()} onClick={() => editor.chain().focus().redo().run()}>
        Redo
      </ToolbarButton>
      <span className="tpl-sep" aria-hidden="true" />
    </>
  );
}

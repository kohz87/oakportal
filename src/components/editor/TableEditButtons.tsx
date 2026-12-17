"use client";

import type { Editor } from "@tiptap/react";
import { ToolbarButton } from "./ToolbarButton";

// Table commands, shown only while the text cursor is inside a table: add a row or column, delete a row, column or the whole table.
export function TableEditButtons({ editor }: { editor: Editor }) {
  if (!editor.isActive("table")) return null;
  return (
    <>
      <span className="tpl-sep" aria-hidden="true" />
      <ToolbarButton label="Add a row below" name="Row below" onClick={() => editor.chain().focus().addRowAfter().run()}>
        Row below
      </ToolbarButton>
      <ToolbarButton label="Add a column to the right" name="Column right" onClick={() => editor.chain().focus().addColumnAfter().run()}>
        Column right
      </ToolbarButton>
      <ToolbarButton label="Delete this row" onClick={() => editor.chain().focus().deleteRow().run()}>
        Delete row
      </ToolbarButton>
      <ToolbarButton label="Delete this column" onClick={() => editor.chain().focus().deleteColumn().run()}>
        Delete column
      </ToolbarButton>
      <ToolbarButton label="Delete this table" onClick={() => editor.chain().focus().deleteTable().run()}>
        Delete table
      </ToolbarButton>
    </>
  );
}

"use client";

import type { Editor } from "@tiptap/react";
import type { ReactNode } from "react";
import type { PageLetter } from "@/lib/templates/letter/page-letter";
import { LetterControls } from "./LetterControls";
import { ListButtons } from "./ListButtons";
import { ParagraphStyleSelect } from "./ParagraphStyleSelect";
import { ShortToolbar } from "./ShortToolbar";
import { TableEditButtons } from "./TableEditButtons";
import { ToolbarButton } from "./ToolbarButton";

export interface DocumentToolbarProps {
  editor: Editor | null;
  /** The font and spacing of the page, which text without its own has. */
  page: PageLetter;
  /** Said at the end of its row. */
  end?: ReactNode;
}

// The toolbar of a document with its values in it. Under More: headings, font and spacing, lists and tables.
export function DocumentToolbar({ editor, page, end }: DocumentToolbarProps) {
  if (!editor) return <div className="tpl-toolbar" aria-hidden="true" />;
  return (
    <ShortToolbar editor={editor} fields={false} end={end}>
      <span className="tpl-group">
        <ParagraphStyleSelect editor={editor} />
        <LetterControls editor={editor} page={page} />
      </span>
      <ListButtons editor={editor} />
      <span className="tpl-group">
        <ToolbarButton label="Align right" active={editor.isActive({ textAlign: "right" })} onClick={() => editor.chain().focus().setTextAlign("right").run()}>
          Right
        </ToolbarButton>
        <ToolbarButton label="Insert table" onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}>
          Table
        </ToolbarButton>
        <ToolbarButton label="Horizontal line" onClick={() => editor.chain().focus().setHorizontalRule().run()}>
          Line
        </ToolbarButton>
      </span>
      <TableEditButtons editor={editor} />
    </ShortToolbar>
  );
}

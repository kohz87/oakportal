"use client";

import type { Editor } from "@tiptap/react";
import type { PageLetter } from "@/lib/templates/letter/page-letter";
import { ToolbarButton } from "./ToolbarButton";
import { EditorHistoryButtons } from "./EditorHistoryButtons";
import { IndentButtons } from "./IndentButtons";
import { InlineStyleButtons } from "./InlineStyleButtons";
import { ListButtons } from "./ListButtons";
import { LetterControls } from "./LetterControls";
import { TableEditButtons } from "./TableEditButtons";
import { ParagraphStyleSelect } from "./ParagraphStyleSelect";

export interface EditorToolbarProps {
  editor: Editor | null;
  // A generated document: Undo, Redo and the rows and columns of a table too.
  documentMode?: boolean;
  // The font and spacing of the page, which text without its own has. Without it they are not known here.
  page?: PageLetter;
}

// The formatting toolbar of a document. Formatting only: its fields are filled in already. A template and a section of the library have ShortToolbar.tsx.
export function EditorToolbar({ editor, documentMode = false, page }: EditorToolbarProps) {
  if (!editor) return <div className="tpl-toolbar" aria-hidden="true" />;
  return (
    <div className="tpl-toolbar tpl-toolbar-groups" role="toolbar" aria-label="Formatting">
      {documentMode ? <EditorHistoryButtons editor={editor} /> : null}
      <span className="tpl-group">
        <ParagraphStyleSelect editor={editor} />
        <LetterControls editor={editor} page={page} />
      </span>
      <InlineStyleButtons editor={editor} />
      <ListButtons editor={editor} />
      <span className="tpl-group">
        <ToolbarButton label="Align left" active={editor.isActive({ textAlign: "left" })} onClick={() => editor.chain().focus().setTextAlign("left").run()}>
          Left
        </ToolbarButton>
        <ToolbarButton label="Align centre" active={editor.isActive({ textAlign: "center" })} onClick={() => editor.chain().focus().setTextAlign("center").run()}>
          Centre
        </ToolbarButton>
        <ToolbarButton label="Align right" active={editor.isActive({ textAlign: "right" })} onClick={() => editor.chain().focus().setTextAlign("right").run()}>
          Right
        </ToolbarButton>
        <ToolbarButton label="Justify" active={editor.isActive({ textAlign: "justify" })} onClick={() => editor.chain().focus().setTextAlign("justify").run()}>
          Justify
        </ToolbarButton>
      </span>
      <span className="tpl-group">
        <IndentButtons editor={editor} />
      </span>
      <span className="tpl-group">
        <ToolbarButton label="Insert table" onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}>
          Table
        </ToolbarButton>
        <ToolbarButton label="Horizontal line" onClick={() => editor.chain().focus().setHorizontalRule().run()}>
          Line
        </ToolbarButton>
      </span>
      {documentMode ? <TableEditButtons editor={editor} /> : null}
    </div>
  );
}

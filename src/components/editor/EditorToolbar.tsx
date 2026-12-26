"use client";

import type { Editor } from "@tiptap/react";
import type { PageLetter } from "@/lib/templates/letter/page-letter";
import { ToolbarButton } from "./ToolbarButton";
import { EditorHistoryButtons } from "./EditorHistoryButtons";
import { InlineStyleButtons } from "./InlineStyleButtons";
import { InsertFieldMenu } from "./InsertFieldMenu";
import { LetterControls } from "./LetterControls";
import { TableEditButtons } from "./TableEditButtons";
import { SectionMenu } from "./SectionMenu";
import { PartialMenu, type PartialOption } from "./PartialMenu";
import { headingValue, type HeadingValue } from "./heading-value";
import { paragraphNode } from "./paragraph-node";
import { selectedPiece } from "./selected-piece";
import { setHeading } from "./set-heading";

export interface EditorToolbarProps {
  editor: Editor | null;
  partials?: readonly PartialOption[];
  // Document mode: formatting only, no menus for fields and sections (a generated document holds finished text).
  documentMode?: boolean;
  // The template editor: the menu for sections and references to them.
  sections?: boolean;
  // The font and spacing of the page, which text without its own has. Without it they are not known here.
  page?: PageLetter;
}

const HEADING_OPTIONS: readonly { value: HeadingValue; label: string }[] = [
  { value: "p", label: "Paragraph" },
  { value: "h1", label: "Heading 1" },
  { value: "h2", label: "Heading 2" },
  { value: "h3", label: "Heading 3" },
];

// The formatting toolbar. Fields and sections of the library are inserted as tokens the renderer fills in later.
export function EditorToolbar({ editor, partials = [], documentMode = false, sections = false, page }: EditorToolbarProps) {
  if (!editor) return <div className="tpl-toolbar" aria-hidden="true" />;
  return (
    <div className="tpl-toolbar tpl-toolbar-groups" role="toolbar" aria-label="Formatting">
      {documentMode ? <EditorHistoryButtons editor={editor} /> : null}
      <span className="tpl-group">
        <select
          className="input"
          aria-label="Paragraph style"
          value={headingValue(editor)}
          onChange={(event) => setHeading(editor, event.target.value as HeadingValue)}
        >
          {HEADING_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <LetterControls editor={editor} page={page} />
      </span>
      <InlineStyleButtons editor={editor} />
      <span className="tpl-group">
        <ToolbarButton label="Bulleted list" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          • List
        </ToolbarButton>
        <ToolbarButton label="Numbered list" name="1. List, numbered" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          1. List
        </ToolbarButton>
      </span>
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
        <ToolbarButton label="Insert table" onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}>
          Table
        </ToolbarButton>
        <ToolbarButton label="Horizontal line" onClick={() => editor.chain().focus().setHorizontalRule().run()}>
          Line
        </ToolbarButton>
      </span>
      {documentMode ? <TableEditButtons editor={editor} /> : null}
      {documentMode ? null : (
        <span className="tpl-group">
          <InsertFieldMenu editor={editor} repeat={sections ? selectedPiece(editor.state)?.attrs?.repeat : null} />
          <PartialMenu partials={partials} onPick={(partial) => editor.chain().focus().insertContent(paragraphNode("{{> " + partial.name + "}}")).run()} />
          {sections ? <SectionMenu editor={editor} /> : null}
        </span>
      )}
    </div>
  );
}

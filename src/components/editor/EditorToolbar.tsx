"use client";

import type { ReactNode } from "react";
import type { Editor } from "@tiptap/react";
import type { PlaceholderEntry, RepeatBlock } from "@/lib/templates/placeholder-catalogue";
import type { PageLetter } from "@/lib/templates/letter/page-letter";
import { ToolbarButton } from "./ToolbarButton";
import { EditorHistoryButtons } from "./EditorHistoryButtons";
import { LetterControls } from "./LetterControls";
import { TableEditButtons } from "./TableEditButtons";
import { PlaceholderMenu } from "./PlaceholderMenu";
import { SectionMenu } from "./SectionMenu";
import { PartialMenu, type PartialOption } from "./PartialMenu";
import { headingValue, type HeadingValue } from "./heading-value";
import { paragraphNode } from "./paragraph-node";
import { selectedPiece } from "./selected-piece";
import { setHeading } from "./set-heading";
import { textNode } from "./text-node";

export interface EditorToolbarProps {
  editor: Editor | null;
  partials?: readonly PartialOption[];
  // Document mode: formatting only, no placeholder or partial menus (a generated document holds finished text).
  documentMode?: boolean;
  // The template editor: the menu for sections and references to them.
  sections?: boolean;
  // The font and spacing of the page, which text without its own has. Without it (a partial) they are not known here.
  page?: PageLetter;
  // Compact: font, size, Bold, Italic, Underline, Numbered list and the Insert field and Insert partial menus (the partial editor).
  compact?: boolean;
  // Compact mode: a control at the right end of the toolbar row.
  end?: ReactNode;
}

const HEADING_OPTIONS: readonly { value: HeadingValue; label: string }[] = [
  { value: "p", label: "Paragraph" },
  { value: "h1", label: "Heading 1" },
  { value: "h2", label: "Heading 2" },
  { value: "h3", label: "Heading 3" },
];

// The formatting toolbar. Placeholders and partials are inserted as tokens the renderer fills in later.
export function EditorToolbar({ editor, partials = [], documentMode = false, sections = false, compact = false, end, page }: EditorToolbarProps) {
  if (!editor) return <div className="tpl-toolbar" aria-hidden="true" />;
  const insertField = (entry: Pick<PlaceholderEntry, "key">) =>
    editor.chain().focus().insertContent(textNode("{{" + entry.key + "}}")).run();
  const insertRepeat = (block: RepeatBlock) =>
    editor
      .chain()
      .focus()
      .insertContent([
        paragraphNode("{{#each " + block.list + " as " + block.alias + "}}"),
        ...block.fields.map((field) => paragraphNode("{{" + field.key + "}}")),
        paragraphNode("{{/each}}"),
      ])
      .run();
  const insertPartial = (partial: PartialOption) => editor.chain().focus().insertContent(paragraphNode("{{> " + partial.name + "}}")).run();
  if (compact) {
    return (
      <div className="tpl-toolbar tpl-toolbar-flat" role="toolbar" aria-label="Formatting">
        <LetterControls editor={editor} />
        <ToolbarButton label="Bold" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}>
          Bold
        </ToolbarButton>
        <ToolbarButton label="Italic" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}>
          Italic
        </ToolbarButton>
        <ToolbarButton label="Underline" active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()}>
          Underline
        </ToolbarButton>
        <ToolbarButton label="Numbered list" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          Numbered list
        </ToolbarButton>
        <PlaceholderMenu onPickField={insertField} onPickRepeat={insertRepeat} />
        <PartialMenu partials={partials} onPick={insertPartial} />
        {end ? <span className="tpl-toolbar-end">{end}</span> : null}
      </div>
    );
  }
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
          <PlaceholderMenu onPickField={insertField} onPickRepeat={insertRepeat} repeat={sections ? selectedPiece(editor.state)?.attrs?.repeat : null} />
          <PartialMenu partials={partials} onPick={insertPartial} />
          {sections ? <SectionMenu editor={editor} /> : null}
        </span>
      )}
    </div>
  );
}

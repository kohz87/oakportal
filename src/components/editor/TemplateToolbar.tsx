"use client";

import type { Editor } from "@tiptap/react";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import type { PageLetter } from "@/lib/templates/letter/page-letter";
import { LetterControls } from "./LetterControls";
import { ListButtons } from "./ListButtons";
import { ParagraphStyleSelect } from "./ParagraphStyleSelect";
import { PartialMenu, type PartialOption } from "./PartialMenu";
import { SectionMenu } from "./SectionMenu";
import { selectedPiece } from "./selected-piece";
import { ShortToolbar } from "./ShortToolbar";
import { ToolbarButton } from "./ToolbarButton";
import { typingPlace } from "./typing-place";

export interface TemplateToolbarProps {
  editor: Editor | null;
  /** The font and spacing of the page, which text without its own has. */
  page: PageLetter;
  sections: readonly PartialOption[];
  /** The questions the published template asks, with their types. */
  specs: readonly FieldSpec[];
  /** Puts the wording of a section of the library where the cursor is. */
  onLibrary: (name: string) => void;
  /** Says why a control did nothing. */
  say: (words: string) => void;
}

// The toolbar of a template. Under More: headings, font and spacing, lists, tables, and what goes in as one piece.
export function TemplateToolbar({ editor, page, sections, specs, onLibrary, say }: TemplateToolbarProps) {
  if (!editor) return <div className="tpl-toolbar" aria-hidden="true" />;
  const mayChange = (field: boolean) => {
    const place = typingPlace(editor.state);
    if (place === "text") return true;
    say(field ? "Click in the wording first, where the field goes." : place === "none" ? "Click in the wording first." : "Select words of a section that is only in this template. Others follow the library.");
    return false;
  };
  return (
    <ShortToolbar editor={editor} repeat={selectedPiece(editor.state)?.attrs?.repeat} specs={specs} mayChange={mayChange}>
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
      <span className="tpl-group">
        <SectionMenu editor={editor} />
        <PartialMenu partials={sections} onPick={(one) => onLibrary(one.name)} />
      </span>
    </ShortToolbar>
  );
}

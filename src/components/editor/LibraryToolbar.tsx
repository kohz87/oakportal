"use client";

import { useState } from "react";
import type { Editor } from "@tiptap/react";
import { EditorHistoryButtons } from "./EditorHistoryButtons";
import { InlineStyleButtons } from "./InlineStyleButtons";
import { InsertFieldMenu } from "./InsertFieldMenu";
import { insertSignature } from "./insert-signature";
import { LetterControls } from "./LetterControls";
import { paragraphNode } from "./paragraph-node";
import { PartialMenu, type PartialOption } from "./PartialMenu";
import { ToolbarButton } from "./ToolbarButton";

const ALIGNS = [["left", "Left", "Align left"], ["center", "Centre", "Align centre"], ["justify", "Justify", "Justify"]] as const;

// The toolbar of a section of the library: what most changes need, and the rest (font, lists, a signature block, another section) under More.
export function LibraryToolbar({ editor, sections }: { editor: Editor | null; sections: readonly PartialOption[] }) {
  const [more, setMore] = useState(false);
  if (!editor) return <div className="tpl-toolbar" aria-hidden="true" />;
  return (
    <div className="tpl-toolbar tpl-toolbar-groups tpl-toolbar-wrap" role="toolbar" aria-label="Formatting">
      <EditorHistoryButtons editor={editor} />
      <InlineStyleButtons editor={editor} />
      <span className="tpl-group">
        {ALIGNS.map(([value, text, label]) => (
          <ToolbarButton key={value} label={label} active={editor.isActive({ textAlign: value })} onClick={() => editor.chain().focus().setTextAlign(value).run()}>
            {text}
          </ToolbarButton>
        ))}
      </span>
      <InsertFieldMenu editor={editor} />
      <button type="button" className="btn sm" aria-expanded={more} onClick={() => setMore(!more)}>
        {more ? "Less" : "More"}
      </button>
      {more ? (
        <div className="tpl-toolbar-more">
          <span className="tpl-group">
            <LetterControls editor={editor} />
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
            <ToolbarButton
              label="Signature block"
              onClick={() => {
                editor.view.dispatch(insertSignature(editor.state, ""));
                editor.commands.focus();
              }}
            >
              Signature block
            </ToolbarButton>
            <PartialMenu partials={sections} onPick={(one) => editor.chain().focus().insertContent(paragraphNode("{{> " + one.name + "}}")).run()} />
          </span>
        </div>
      ) : null}
    </div>
  );
}

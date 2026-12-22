"use client";

import type { ReactNode } from "react";
import { EditorContent, useEditor, type Editor, type JSONContent } from "@tiptap/react";
import { buildEditorExtensions } from "./editor-extensions";
import { EditorToolbar } from "./EditorToolbar";
import { SideBySide } from "./SideBySide";
import type { PartialOption } from "./PartialMenu";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";

export interface RichEditorProps {
  initialJson: unknown;
  onChange: (json: JSONContent) => void;
  partials: readonly PartialOption[];
  /** The short toolbar the partial editor uses. */
  compact?: boolean;
  /** Placed at the right end of the compact toolbar (the partial editor's "…"). */
  toolbarEnd?: ReactNode;
  /** Turns sections on, and draws this beside the text (the template editor's section list). */
  side?: (editor: Editor) => ReactNode;
}

// The Word-style editor: a sticky toolbar above an A4-width page. The page scrolls with the screen;
// nothing inside the editor scrolls on its own.
export function RichEditor({ initialJson, onChange, partials, compact = false, toolbarEnd, side }: RichEditorProps) {
  const editor = useEditor({
    extensions: buildEditorExtensions({ sections: side !== undefined }),
    content: isTiptapNode(initialJson) ? (initialJson as JSONContent) : undefined,
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editorProps: { attributes: { class: "tpl-page-text", "aria-label": "Document text" } },
    // Only a change the person made counts. On first focus the editor adds an empty last line by itself (after a table, list or
    // heading); that must not look like unsaved work. The next real edit sends the whole text, that line included.
    onUpdate: ({ editor: current, transaction }) => {
      if (transaction.docChanged) onChange(current.getJSON());
    },
  });
  const page = (
    <div className="tpl-editor">
      <EditorToolbar editor={editor} partials={partials} compact={compact} end={toolbarEnd} sections={side !== undefined} />
      <div className="tpl-paper">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
  return side ? <SideBySide side={editor ? side(editor) : null}>{page}</SideBySide> : page;
}

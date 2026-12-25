"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { EditorContent, useEditor, type Editor, type JSONContent } from "@tiptap/react";
import { buildEditorExtensions } from "./editor-extensions";
import { EditorToolbar } from "./EditorToolbar";
import { SideBySide } from "./SideBySide";
import type { PartialOption } from "./PartialMenu";
import { marginVars } from "@/lib/templates/margins/margin-vars";
import { ownMarginsOf } from "@/lib/templates/margins/own-margins-of";
import type { PageMargins } from "@/lib/templates/template-page-css";
import { letterVars } from "@/lib/templates/letter/letter-vars";
import { DEFAULT_LETTER } from "@/lib/templates/letter/page-letter";
import { letterRule } from "@/lib/templates/letter/letter-rule";
import { readLetter } from "@/lib/templates/letter/read-letter";
import { pageLetterOf } from "@/lib/templates/letter/page-letter-of";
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
  /** The page it prints on: its size, and the margins of a text without its own. */
  paper?: { pageSize: string; margins: PageMargins };
  /** Given the editor once it is there, for controls that stand elsewhere on the screen. */
  onReady?: (editor: Editor) => void;
}

const LETTER_WIDTH = { "--doc-width": "8.5in" } as CSSProperties;

// The Word-style editor: a sticky toolbar above an A4-width page. The page scrolls with the screen;
// nothing inside the editor scrolls on its own.
export function RichEditor({ initialJson, onChange, partials, compact = false, toolbarEnd, side, paper, onReady }: RichEditorProps) {
  const [opened] = useState(() => (isTiptapNode(initialJson) ? readLetter(initialJson) : undefined));
  const editor = useEditor({
    extensions: buildEditorExtensions({ sections: side !== undefined, follows: letterRule(opened) === "now" }),
    content: opened as JSONContent | undefined,
    immediatelyRender: false,
    onCreate: ({ editor: ready }) => onReady?.(ready),
    shouldRerenderOnTransaction: true,
    editorProps: { attributes: { class: "tpl-page-text", "aria-label": "Document text" } },
    // Only a change the person made counts. On first focus the editor adds an empty last line by itself (after a table, list or
    // heading); that must not look like unsaved work. The next real edit sends the whole text, that line included.
    onUpdate: ({ editor: current, transaction }) => {
      if (transaction.docChanged) onChange(current.getJSON());
    },
  });
  // A partial has no page of its own: its text takes the font of the template it is put in.
  const letter = pageLetterOf(editor?.state.doc);
  const page = (
    <div className="tpl-editor">
      <EditorToolbar editor={editor} partials={partials} compact={compact} end={toolbarEnd} sections={side !== undefined} page={side ? (letter ?? DEFAULT_LETTER) : undefined} />
      <div className="tpl-paper" style={{ ...letterVars(letter), ...marginVars(ownMarginsOf(editor?.state.doc) ?? paper?.margins ?? null) }}>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
  return side ? <SideBySide side={editor ? side(editor) : null} style={paper?.pageSize === "LETTER" ? LETTER_WIDTH : undefined}>{page}</SideBySide> : page;
}

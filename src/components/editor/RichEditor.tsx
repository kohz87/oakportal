"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { useEditor, type Editor, type JSONContent } from "@tiptap/react";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { letterRule } from "@/lib/templates/letter/letter-rule";
import { DEFAULT_LETTER } from "@/lib/templates/letter/page-letter";
import { pageLetterOf } from "@/lib/templates/letter/page-letter-of";
import { readLetter } from "@/lib/templates/letter/read-letter";
import type { Paper } from "@/lib/templates/margins/paper";
import type { SeenZoom } from "@/lib/templates/sheets/sheet-zoom";
import { ownMarginsOf } from "@/lib/templates/margins/own-margins-of";
import { buildEditorExtensions } from "./editor-extensions";
import { FieldCard } from "./fields/FieldCard";
import { PasteFields } from "./fields/PasteFields";
import type { PartialOption } from "./PartialMenu";
import { pieceRanges } from "./piece-ranges";
import { scrollEdges } from "./scroll-edges";
import { SECTION_VIEW } from "./section-view";
import { SheetPaper } from "./sheets/SheetPaper";
import { useSheetZoom } from "./sheets/use-sheet-zoom";
import { TemplateToolbar } from "./TemplateToolbar";
import { useSideHeight } from "./use-side-height";

export interface RichEditorProps {
  initialJson: unknown;
  onChange: (json: JSONContent) => void;
  /** The sections of the library, to put one among other words. */
  sections: readonly PartialOption[];
  /** The questions the published template asks, with their types. */
  specs: readonly FieldSpec[];
  onLibrary: (name: string) => void;
  /** Gets the wording of these before words that hold them go in; answers why it could not. */
  onNeed?: (names: string[]) => Promise<string | null>;
  /** Says something in passing: why a control did nothing, or that wording follows the library. */
  say: (words: string) => void;
  /** What stands beside the text: the list of its sections. */
  side: (editor: Editor) => ReactNode;
  /** The page it prints on. */
  paper: Paper;
  /** Somebody who may not change templates reads the text. */
  canEdit: boolean;
  /** Given the editor once it is there, for controls that stand elsewhere on the screen. */
  onReady: (editor: Editor) => void;
  /** Told how large the pages are shown, for the control that changes it. */
  onSeen?: (seen: SeenZoom) => void;
}

const LETTER_WIDTH = { "--doc-width": "8.5in" } as CSSProperties;

// The editor of a template: the list of its sections at the left and the paper at the right, with a sticky toolbar above it. The page scrolls; nothing in it scrolls on its own, and the list follows along.
export function RichEditor({ initialJson, onChange, sections, specs, onLibrary, onNeed, say, side, paper, canEdit, onReady, onSeen }: RichEditorProps) {
  const [zoom] = useSheetZoom();
  const [opened] = useState(() => (isTiptapNode(initialJson) ? readLetter(initialJson) : undefined));
  const [tell] = useState(() => () => say("Its words follow the library. Make its own copy to change them here."));
  const sideRef = useSideHeight();
  const editor = useEditor({
    extensions: buildEditorExtensions({ sections: { onLinked: tell }, follows: letterRule(opened) === "now" }),
    content: opened as JSONContent | undefined,
    immediatelyRender: false,
    editable: canEdit,
    onCreate: ({ editor: ready }) => onReady(ready),
    shouldRerenderOnTransaction: true,
    editorProps: { ...scrollEdges(), attributes: { class: "tpl-page-text", "aria-label": "Document text" } },
    // Only a change the person made counts. On first focus the editor adds an empty last line by itself (after a table, list or
    // heading); that must not look like unsaved work. The next real edit sends the whole text, that line included.
    onUpdate: ({ editor: current, transaction }) => {
      if (transaction.docChanged) onChange(current.getJSON());
    },
  });
  const letter = pageLetterOf(editor?.state.doc);
  const words = editor ? SECTION_VIEW.getState(editor.state)?.words : undefined;
  const isEmpty = editor !== null && editor.state.doc.textContent.trim() === "" && !pieceRanges(editor.state.doc).some((one) => one.attrs);
  return (
    <div className="tpl-two tpl-follow" style={paper.pageSize === "LETTER" ? LETTER_WIDTH : undefined}>
      <div className="tpl-side" ref={sideRef}>
        {editor ? side(editor) : null}
        {editor ? <PasteFields editor={editor} place="template" specs={specs} onNeed={onNeed} /> : null}
      </div>
      <div className="tpl-editor">
        {canEdit ? <TemplateToolbar editor={editor} page={letter ?? DEFAULT_LETTER} sections={sections} specs={specs} onLibrary={onLibrary} say={say} /> : null}
        <SheetPaper
          className={isEmpty ? "tpl-paper-empty" : undefined}
          editor={editor}
          paper={paper}
          letter={letter}
          margins={ownMarginsOf(editor?.state.doc)}
          copy={async (follows) => (await import("./sheets/print-template")).printTemplate(editor!.state.doc, SECTION_VIEW.getState(editor!.state)?.words ?? new Map(), follows)}
          follows={[words]}
          zoom={zoom}
          onSeen={onSeen}
        >
          {isEmpty ? <p className="tpl-start">Nothing here yet. Add the first section, and it shows here as it prints. For what differs in each document, such as an amount or a name, use Insert field, then New field.</p> : null}
        </SheetPaper>
        {editor ? <FieldCard editor={editor} specs={specs} /> : null}
      </div>
    </div>
  );
}

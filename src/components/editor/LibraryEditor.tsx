"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useEditor, type Editor, type JSONContent } from "@tiptap/react";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { letterRule } from "@/lib/templates/letter/letter-rule";
import { readLetter } from "@/lib/templates/letter/read-letter";
import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";
import type { SeenZoom } from "@/lib/templates/sheets/sheet-zoom";
import { DEFAULT_MARGINS } from "@/lib/templates/template-page-css";
import { buildEditorExtensions } from "./editor-extensions";
import { FieldCard } from "./fields/FieldCard";
import { PasteFields } from "./fields/PasteFields";
import { LibraryToolbar } from "./LibraryToolbar";
import type { PartialOption } from "./PartialMenu";
import { scrollEdges } from "./scroll-edges";
import { SECTION_NUMBER } from "./section-number";
import { SheetPaper } from "./sheets/SheetPaper";
import { useSheetZoom } from "./sheets/use-sheet-zoom";
import { useSideHeight } from "./use-side-height";

export interface LibraryEditorProps {
  /** The wording as JSON text, "" when there is none. Read once. */
  initial: string;
  /** Words kept only as HTML, opened as text in place of initial; onOpened then gives them as the editor holds them. */
  oldText?: string | null;
  onOpened?: (json: JSONContent) => void;
  onChange: (json: JSONContent) => void;
  /** The other sections of the library, to put in this one. */
  sections: readonly PartialOption[];
  /** False for a person who may only look: no toolbar, and the text takes no typing. */
  canEdit: boolean;
  numbered: boolean;
  numberStop: boolean;
  /** The list of people it prints for each of, when it does. */
  repeat?: SectionRepeat | null;
  /** The heading kept beside the wording, printed above it; it then has the number. */
  heading: string;
  /** What stands beside the text. editor is null until the text is there. */
  side: (editor: Editor | null) => ReactNode;
  /** Told how large the pages are shown, for the control that changes it. */
  onSeen?: (seen: SeenZoom) => void;
}

// A section has no page of its own: it is shown on the one most templates print on.
const PAPER = { pageSize: "A4", margins: DEFAULT_MARGINS };

// The editor of one section of the library: what is set about it at the left, its wording at the right on the sheets it fills when printed alone, with the number it prints with. One page scroll: the left column
// follows along.
export function LibraryEditor({ initial, oldText = null, onOpened, onChange, sections, canEdit, numbered, numberStop, repeat, heading, side, onSeen }: LibraryEditorProps) {
  const [zoom] = useSheetZoom();
  const [opened] = useState(() => {
    const json: unknown = initial === "" ? null : JSON.parse(initial);
    return isTiptapNode(json) ? readLetter(json) : undefined;
  });
  const sideRef = useSideHeight();
  const editor = useEditor({
    extensions: buildEditorExtensions({ librarySection: true, follows: letterRule(opened) === "now" }),
    content: oldText ?? (opened as JSONContent | undefined),
    onCreate: ({ editor: made }) => {
      if (oldText !== null) onOpened?.(made.getJSON());
    },
    immediatelyRender: false,
    editable: canEdit,
    shouldRerenderOnTransaction: true,
    editorProps: { ...scrollEdges(), attributes: { class: "tpl-page-text", "aria-label": "Wording of the section" } },
    // As in RichEditor: only a change the person made counts.
    onUpdate: ({ editor: current, transaction }) => {
      if (transaction.docChanged) onChange(current.getJSON());
    },
  });
  const isHeaded = heading.trim() !== "";
  useEffect(() => {
    if (editor) editor.view.dispatch(editor.state.tr.setMeta(SECTION_NUMBER, { numbered: numbered && !isHeaded, numberStop }));
  }, [editor, numbered, numberStop, isHeaded]);
  return (
    <div className="tpl-two tpl-lib">
      <div className="tpl-side" ref={sideRef}>
        {side(editor)}
        {editor ? <PasteFields editor={editor} place="section" /> : null}
      </div>
      <div className="tpl-editor">
        {canEdit ? <LibraryToolbar editor={editor} sections={sections} repeat={repeat} /> : null}
        <SheetPaper
          editor={editor}
          paper={PAPER}
          letter={null}
          margins={null}
          copy={async (follows) => (await import("./sheets/print-library")).printLibrary(editor!.state.doc, { heading, numbered, numberStop }, follows)}
          follows={[heading, numbered, numberStop]}
          zoom={zoom}
          onSeen={onSeen}
        >
          {isHeaded ? (
            <p className={numbered ? "tpl-num" : undefined} data-number={numbered ? (numberStop ? "1." : "1") : undefined}>
              {heading}
            </p>
          ) : null}
        </SheetPaper>
        {editor ? <FieldCard editor={editor} /> : null}
      </div>
    </div>
  );
}

"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState, useEffect, useRef, useState } from "react";
import { useEditor } from "@tiptap/react";
import { UnsavedChangesGuard, useToast } from "@/components/ui";
import { buildEditorExtensions } from "@/components/editor/editor-extensions";
import { EditorToolbar } from "@/components/editor/EditorToolbar";
import { SheetPaper } from "@/components/editor/sheets/SheetPaper";
import type { Paper } from "@/lib/templates/margins/paper";
import { DEFAULT_MARGINS, type PageFont, type PageMargins } from "@/lib/templates/template-page-css";
import { DEFAULT_LETTER, type PageLetter } from "@/lib/templates/letter/page-letter";
import type { ActionState } from "../../../../_shared/action-result";
import { FormError } from "../../../../_shared/FormError";
import { EditorSaveBar } from "./EditorSaveBar";
import { saveDocumentContentAction } from "../actions/save-document-content-action";

export interface DocumentEditorProps {
  documentId: string;
  /** The name of the document, in the head of its page. */
  title: string;
  revision: number;
  initialHtml: string;
  /** The font and spacing the document was made with; null for the default. */
  letter?: PageLetter | null;
  /** The page margins it has of its own; null for the workspace's. */
  margins?: PageMargins | null;
  /** The page it prints on. */
  paper?: Paper;
  /** The font it prints in while it has no letter of its own: the bundled one, or for a document from before that the computer's Georgia. */
  plainFont?: PageFont;
  /** Whether a paragraph takes the font and size of its words: not in a document from before they could be chosen. */
  follows?: boolean;
}

const A4: Paper = { pageSize: "A4", margins: DEFAULT_MARGINS };

// The template editor in document mode: formatting only, no placeholder menus. The page scrolls; nothing inside does.
// The edited HTML is posted in a hidden field and cleaned again on the server. Ctrl+S or Cmd+S saves.
export function DocumentEditor({ documentId, title, revision, initialHtml, letter = null, margins = null, paper = A4, plainFont = "gelasio", follows = true }: DocumentEditorProps) {
  // The text as last saved (or as opened): leaving with anything different asks first.
  const [saved, setSaved] = useState(initialHtml);
  const { toast } = useToast();
  // The text as it is on screen now, and who waits for the running save: the person who chose History.
  const latest = useRef(initialHtml);
  const leaving = useRef<((kept: boolean) => void) | null>(null);
  const save = async (previous: ActionState<{ revision: number }>, formData: FormData) => {
    let kept = false;
    try {
      const result = await saveDocumentContentAction(previous, formData);
      const sent = String(formData.get("html") ?? "");
      if (result.ok) setSaved(sent);
      kept = Boolean(result.ok) && latest.current === sent;
      if (result.ok && !kept && leaving.current) toast("You typed more while the text was saving. Try again to save that too.");
      return result;
    } finally {
      leaving.current?.(kept);
      leaving.current = null;
    }
  };
  const [state, formAction, pending] = useActionState<ActionState<{ revision: number }>, FormData>(save, null);
  useSavedToast(state, "Document saved. The PDF was printed again.");
  const [html, setHtml] = useState(initialHtml);
  const editor = useEditor({
    extensions: buildEditorExtensions({ documentMode: true, follows }),
    content: initialHtml,
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editorProps: { attributes: { class: "tpl-page-text", "aria-label": "Document text" } },
    onUpdate: ({ editor: current }) => {
      latest.current = current.getHTML();
      setHtml(latest.current);
    },
  });
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "s") return;
      event.preventDefault();
      if (!pending) form.current?.requestSubmit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pending]);
  const saveFirst = () =>
    new Promise<boolean>((resolve) => {
      leaving.current?.(false);
      leaving.current = resolve;
      if (!pending) form.current?.requestSubmit();
    });
  const currentRevision = state && state.ok ? state.revision : revision;
  return (
    <form ref={form} action={formAction} className="tpl-editor">
      <UnsavedChangesGuard dirty={html !== saved} saveFirst={saveFirst} />
      <input type="hidden" name="documentId" value={documentId} />
      <input type="hidden" name="revision" value={currentRevision} />
      <input type="hidden" name="html" value={html} />
      <div className="live-page">
        <div className="live-head">
          <h2>{title}</h2>
        </div>
        <EditorToolbar editor={editor} documentMode page={letter ?? DEFAULT_LETTER} />
        <div className="live-pane">
          <SheetPaper
            editor={editor}
            paper={paper}
            letter={letter}
            margins={margins}
            copy={async () => (await import("@/components/editor/sheets/print-html")).printHtml(editor!.state.doc, { html: latest.current, drawn: editor!.getHTML() }, letter ?? plainFont, follows)}
            follows={[follows]}
          />
        </div>
      </div>
      <EditorSaveBar dirty={html !== saved} pending={pending} error={<FormError state={state} />} saveFirst={saveFirst} />
    </form>
  );
}

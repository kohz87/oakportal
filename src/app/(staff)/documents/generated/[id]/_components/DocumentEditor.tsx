"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState, useEffect, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import { UnsavedChangesGuard } from "@/components/ui";
import { buildEditorExtensions } from "@/components/editor/editor-extensions";
import { EditorToolbar } from "@/components/editor/EditorToolbar";
import type { ActionState } from "../../../../_shared/action-result";
import { FormError } from "../../../../_shared/FormError";
import { EditorSaveBar } from "./EditorSaveBar";
import { saveDocumentContentAction } from "../actions/save-document-content-action";

export interface DocumentEditorProps {
  documentId: string;
  revision: number;
  initialHtml: string;
}

// The template editor in document mode: formatting only, no placeholder menus. The page scrolls; nothing inside does.
// The edited HTML is posted in a hidden field and cleaned again on the server. Ctrl+S or Cmd+S saves.
export function DocumentEditor({ documentId, revision, initialHtml }: DocumentEditorProps) {
  // The text as last saved (or as opened): leaving with anything different asks first.
  const [saved, setSaved] = useState(initialHtml);
  const save = async (previous: ActionState<{ revision: number }>, formData: FormData) => {
    const result = await saveDocumentContentAction(previous, formData);
    if (result.ok) setSaved(String(formData.get("html") ?? ""));
    return result;
  };
  const [state, formAction, pending] = useActionState<ActionState<{ revision: number }>, FormData>(save, null);
  useSavedToast(state, "Document saved. The PDF was printed again.");
  const [html, setHtml] = useState(initialHtml);
  const editor = useEditor({
    extensions: buildEditorExtensions({ documentMode: true }),
    content: initialHtml,
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editorProps: { attributes: { class: "tpl-page-text", "aria-label": "Document text" } },
    onUpdate: ({ editor: current }) => setHtml(current.getHTML()),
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
  const currentRevision = state && state.ok ? state.revision : revision;
  return (
    <form ref={form} action={formAction} className="tpl-editor">
      <UnsavedChangesGuard dirty={html !== saved} />
      <input type="hidden" name="documentId" value={documentId} />
      <input type="hidden" name="revision" value={currentRevision} />
      <input type="hidden" name="html" value={html} />
      <div className="tpl-editor">
        <EditorToolbar editor={editor} documentMode />
        <div className="tpl-paper">
          <EditorContent editor={editor} />
        </div>
      </div>
      <EditorSaveBar dirty={html !== saved} pending={pending} backHref={"/documents/generated/" + documentId} />
      <FormError state={state} />
    </form>
  );
}

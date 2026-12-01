"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import { Button, UnsavedChangesGuard } from "@/components/ui";
import { buildEditorExtensions } from "@/components/editor/editor-extensions";
import { EditorToolbar } from "@/components/editor/EditorToolbar";
import type { ActionState } from "../../../../_shared/action-result";
import { FormError } from "../../../../_shared/FormError";
import { saveDocumentContentAction } from "../actions/save-document-content-action";

export interface DocumentEditorProps {
  documentId: string;
  revision: number;
  initialHtml: string;
}

// The template editor in document mode: formatting only, no placeholder menus. The page scrolls; nothing inside does.
// The edited HTML is posted in a hidden field and cleaned again on the server.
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
    extensions: buildEditorExtensions(),
    content: initialHtml,
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editorProps: { attributes: { class: "tpl-page-text", "aria-label": "Document text" } },
    onUpdate: ({ editor: current }) => setHtml(current.getHTML()),
  });
  const currentRevision = state && state.ok ? state.revision : revision;
  return (
    <form action={formAction} className="tpl-editor">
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
      <div className="tpl-save-row">
        <span className="tpl-status" role="status">
          Saving prints the PDF again.
        </span>
        <Button type="submit" variant="primary" disabled={pending}>
          Save
        </Button>
      </div>
      <FormError state={state} />
    </form>
  );
}

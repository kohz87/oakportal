"use client";

import "@docx-editor.dev/core/styles/editor.css";
import { DocxEditor, DocxEditorMenu, type DocxEditorRef } from "@docx-editor.dev/react";
import { unstable_rethrow } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/components/shell/use-theme";
import { Button, UnsavedChangesGuard, useToast } from "@/components/ui";
import { saveWordContentAction } from "../actions/save-word-content-action";
import { EditorSaveBar } from "./EditorSaveBar";

export interface WordDocumentEditorProps {
  documentId: string;
  revision: number;
  title: string;
}

const DOCX_MIME_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

// The File menu keeps only Save and Page setup: Open would load an unrelated file over this document, and Export and Print have nothing
// behind them here (the page has Download Word file and Download PDF).
const MENU = {
  reportIssue: false,
  children: (
    <DocxEditorMenu.File preset={false}>
      <DocxEditorMenu.Save />
      <DocxEditorMenu.PageSetup />
    </DocxEditorMenu.File>
  ),
};

// The in-app editor for a Word document. It opens the Word file, saves it back (and the PDF is printed again), and warns before leaving unsaved
// edits. The editor is not reloaded after a save, so the cursor and the undo history stay.
export function WordDocumentEditor({ documentId, revision, title }: WordDocumentEditorProps) {
  const toast = useToast().toast;
  const { theme } = useTheme();
  const editor = useRef<DocxEditorRef | null>(null);
  const ready = useRef(false);
  const changes = useRef(0);
  const saving = useRef(false);
  // Refs, not state: the editor may keep the onSave it was first given, which must still send the latest revision.
  const savedRevision = useRef(revision);
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoadError(null);
    fetch("/documents/generated/" + encodeURIComponent(documentId) + "/editor-file", { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error((await response.text()) || "The Word file could not be opened.");
        return response.arrayBuffer();
      })
      .then(setBytes)
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setLoadError(err instanceof Error ? err.message : "The Word file could not be opened.");
      });
    return () => controller.abort();
  }, [documentId, attempt]);

  // True when everything on screen is saved.
  async function save(): Promise<boolean> {
    const current = editor.current;
    // A ref, not the state: Ctrl+S and the button can both ask within one render.
    if (!current || saving.current) return false;
    saving.current = true;
    setPending(true);
    try {
      // Read before the file is produced: an edit made while it is being produced is not in it.
      const startedAt = changes.current;
      const buffer = await current.save();
      if (!buffer) {
        toast("The editor is not ready yet. Try again.");
        return false;
      }
      const data = new FormData();
      data.set("documentId", documentId);
      data.set("revision", String(savedRevision.current));
      data.set("file", new Blob([buffer], { type: DOCX_MIME_TYPE }));
      const result = await saveWordContentAction(data);
      if (!result.ok) {
        toast(result.error);
        return false;
      }
      savedRevision.current = result.revision;
      // Edits made while the file was saving stay unsaved.
      const kept = changes.current === startedAt;
      setDirty(!kept);
      toast(result.hasPdf ? "Document saved. The PDF was printed again." : "Document saved, but no PDF could be made for it.");
      return kept;
    } catch (err) {
      unstable_rethrow(err);
      toast("Couldn't reach the server. Try again.");
      return false;
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  async function saveFirst() {
    if (!saving.current) return save();
    toast("The document is still being saved. Try again in a moment.");
    return false;
  }

  if (loadError) {
    return (
      <div className="tpl-save-row" role="alert">
        <span>{loadError}</span>
        <Button onClick={() => setAttempt((count) => count + 1)}>Try again</Button>
      </div>
    );
  }
  if (!bytes) return <p role="status">Loading the Word file...</p>;
  return (
    <>
      <UnsavedChangesGuard dirty={dirty} saveFirst={saveFirst} />
      <div className="word-editor" role="region" aria-label={"Word document: " + title}>
        <DocxEditor
          ref={editor}
          document={bytes}
          title={title}
          mode="edit"
          zoomMode="auto"
          locale="en-SG"
          colorMode={theme}
          menu={MENU}
          // Ctrl+O would still open a file picker with the menu row gone.
          onOpen={() => toast("Opening another file is not available here.")}
          onReady={() => {
            ready.current = true;
          }}
          onChange={() => {
            if (!ready.current) return;
            changes.current++;
            setDirty(true);
          }}
          onSave={() => void save()}
        />
      </div>
      <EditorSaveBar dirty={dirty} pending={pending} onSave={() => void save()} saveFirst={saveFirst} />
    </>
  );
}

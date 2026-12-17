"use client";

import dynamic from "next/dynamic";
import type { WordDocumentEditorProps } from "./WordDocumentEditor";

// The Word editor is large, so it loads only when a Word document is opened, and never on the server.
const WordDocumentEditor = dynamic(() => import("./WordDocumentEditor").then((module) => module.WordDocumentEditor), {
  ssr: false,
  loading: () => <p role="status">Loading the editor...</p>,
});

export function WordDocumentEditorLoader(props: WordDocumentEditorProps) {
  return <WordDocumentEditor {...props} />;
}

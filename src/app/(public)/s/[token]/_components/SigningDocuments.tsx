"use client";

import { useState } from "react";
import { progressNoun } from "../_lib/progress-noun";
import { signingProgress } from "../_lib/signing-progress";
import type { FieldGuide, OtherMark, SignDocument, SignField, SigningAnswers } from "../_lib/signing-model";
import { DocumentPicker } from "./DocumentPicker";
import { DocumentViewer } from "./DocumentViewer";
import { ViewerToolbar } from "./ViewerToolbar";

// The signer's documents. With more than one, a picker names the open one and lists them all with their progress. Every
// document stays mounted, so switching keeps the answers and the drawn pages; a hidden document only loads when it is picked. Preview shows them all, stacked.
export function SigningDocuments({
  documents,
  marks,
  answers,
  activeId,
  onActive,
  currentId,
  invalidIds,
  currentProblem,
  guide,
  jump,
  frozen,
  onActivate,
  onReload,
}: {
  documents: SignDocument[];
  marks: OtherMark[];
  answers: SigningAnswers;
  activeId: string;
  onActive(id: string): void;
  currentId: string | null;
  invalidIds: string[];
  currentProblem?: string;
  guide?: FieldGuide;
  jump: { id: string; nonce: number } | null;
  frozen: boolean;
  onActivate(field: SignField, box: { width: number; height: number } | null): void;
  onReload(): void;
}) {
  const [zoom, setZoom] = useState(1);
  const active = documents.find((doc) => doc.id === activeId) ?? documents[0];
  // One word for the whole envelope, so the picker says the same as the header.
  const noun = progressNoun(documents.flatMap((doc) => doc.fields));
  const entries = documents.map((doc) => {
    const progress = signingProgress(doc.fields, answers);
    return { id: doc.id, name: doc.name, progress: progress.total > 0 ? `${progress.done} of ${progress.total} ${noun}` : "Nothing to fill" };
  });

  // With several documents the open one is named by the picker; otherwise the toolbar names it. The staff preview stacks every
  // document, so each has its own name and Open PDF.
  const picking = !frozen && documents.length > 1;

  return (
    <div className="sgn-docs">
      {!frozen && active ? (
        <div className="sgn-bar">
          {picking ? <DocumentPicker documents={entries} activeId={active.id} onPick={onActive} /> : null}
          <ViewerToolbar zoom={zoom} onZoom={setZoom} openHref={active.fileUrl} name={picking ? undefined : active.name} />
        </div>
      ) : null}
      {documents.map((doc) => {
        const visible = frozen || doc.id === active?.id;
        return (
          <div key={doc.id} hidden={!visible}>
            {frozen ? <ViewerToolbar zoom={zoom} onZoom={setZoom} openHref={doc.fileUrl} name={doc.name} /> : null}
            <DocumentViewer
              doc={doc}
              marks={marks.filter((mark) => mark.documentId === doc.id)}
              answers={answers}
              currentId={currentId}
              invalidIds={invalidIds}
              currentProblem={currentProblem}
              guide={guide}
              jump={jump}
              zoom={zoom}
              visible={visible}
              onActivate={onActivate}
              onReload={onReload}
            />
          </div>
        );
      })}
    </div>
  );
}

"use client";

import { useState } from "react";
import { Tabs } from "@/components/ui";
import { signingProgress } from "../_lib/signing-progress";
import type { OtherMark, SignDocument, SignField, SigningAnswers } from "../_lib/signing-model";
import { DocumentViewer } from "./DocumentViewer";
import { ViewerToolbar } from "./ViewerToolbar";

// The signer's documents. With more than one, a tab for each shows its own progress. Every document stays mounted, so switching
// tabs keeps the answers and the drawn pages; a hidden document only loads when its tab is opened. Preview shows them all, stacked.
export function SigningDocuments({
  documents,
  marks,
  answers,
  activeId,
  onActive,
  currentId,
  invalidIds,
  currentProblem,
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
  jump: { id: string; nonce: number } | null;
  frozen: boolean;
  onActivate(field: SignField, box: { width: number; height: number } | null): void;
  onReload(): void;
}) {
  const [zoom, setZoom] = useState(1);
  const active = documents.find((doc) => doc.id === activeId) ?? documents[0];
  const tabs = documents.map((doc) => {
    const progress = signingProgress(doc.fields, answers);
    return { value: doc.id, label: progress.total > 0 ? `${doc.name} · ${progress.done} of ${progress.total}` : doc.name };
  });

  // With tabs the open document is named by its tab; otherwise the toolbar names it. The staff preview stacks every document,
  // so each has its own name and Open PDF.
  const tabbed = !frozen && documents.length > 1;

  return (
    <div className="sgn-docs">
      {!frozen && active ? (
        <div className="sgn-bar">
          {tabbed ? <Tabs label="Documents" items={tabs} value={active.id} onChange={onActive} /> : null}
          <ViewerToolbar zoom={zoom} onZoom={setZoom} openHref={active.fileUrl} name={tabbed ? undefined : active.name} />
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

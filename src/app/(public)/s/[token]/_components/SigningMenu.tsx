"use client";

import { ClipText, MoreMenu } from "@/components/ui";

// The "…" menu in the signing header: download the original, finish later, and decline.
export function SigningMenu({
  documents,
  onFinishLater,
  onDecline,
}: {
  documents: { name: string; fileUrl: string }[];
  onFinishLater(): void;
  onDecline(): void;
}) {
  return (
    <MoreMenu label="More actions">
      {(close) => (
        <>
          {documents.map((doc) => (
            <a key={doc.fileUrl} className="btn sgn-menu-item" href={doc.fileUrl} download={doc.name} title={doc.name} onClick={close}>
              <ClipText text={documents.length === 1 ? "Download the original" : "Download " + doc.name} />
            </a>
          ))}
          <button
            type="button"
            className="btn sgn-menu-item"
            onClick={() => {
              close();
              onFinishLater();
            }}
          >
            Finish later
          </button>
          <button
            type="button"
            className="btn sgn-menu-item"
            onClick={() => {
              close();
              onDecline();
            }}
          >
            Decline to sign
          </button>
        </>
      )}
    </MoreMenu>
  );
}

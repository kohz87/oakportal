"use client";

import { MoreMenu } from "@/components/ui";

// The "…" menu in the signing header: download the original, and decline. Round 2: "Finish later" goes here, above Decline.
export function SigningMenu({ documents, onDecline }: { documents: { name: string; fileUrl: string }[]; onDecline(): void }) {
  return (
    <MoreMenu label="More actions">
      {(close) => (
        <>
          {documents.map((doc) => (
            <a key={doc.fileUrl} className="btn" href={doc.fileUrl} download={doc.name} onClick={close}>
              {documents.length === 1 ? "Download the original" : "Download " + doc.name}
            </a>
          ))}
          <button
            type="button"
            className="btn"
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

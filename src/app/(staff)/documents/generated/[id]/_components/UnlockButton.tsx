"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { UnlockForm } from "./UnlockForm";

// The "Unlock to edit" button of a finalised document. It opens a small dialog that says what unlocking does and asks for the reason.
export function UnlockButton({ documentId, outForSigning }: { documentId: string; outForSigning?: { id: string; title: string } | null }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button icon="lock" onClick={() => setOpen(true)}>
        Unlock to edit
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Unlock this document">
        <h2>Unlock to edit?</h2>
        {outForSigning ? (
          <>
            <p>This document is out for signing, so it stays locked. Void the envelope first.</p>
            <Link href={"/documents/esigning/" + encodeURIComponent(outForSigning.id)}>Open the envelope &quot;{outForSigning.title}&quot;</Link>
            <div className="acts end">
              <Button onClick={() => setOpen(false)}>Close</Button>
            </div>
          </>
        ) : (
          <>
            <p className="mut">
              Unlocking puts the document back to draft so it can be changed. Finalise it again before sending it for signing. The copy already
              in the company vault stays as it is. The reason is kept in the audit log.
            </p>
            <UnlockForm documentId={documentId} onCancel={() => setOpen(false)} />
          </>
        )}
      </Dialog>
    </>
  );
}

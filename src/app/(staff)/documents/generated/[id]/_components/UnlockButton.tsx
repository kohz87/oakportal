"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { UnlockForm } from "./UnlockForm";

// The Unlock button of a finalised document. It opens a small dialog that asks for the reason, which is kept in the audit log.
export function UnlockButton({ documentId }: { documentId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button icon="lock" onClick={() => setOpen(true)}>
        Unlock
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Unlock this document">
        <h2>Unlock to edit?</h2>
        <p className="mut">Puts the document back to draft. The reason is kept in the audit log.</p>
        <UnlockForm documentId={documentId} />
        <div className="acts">
          <Button onClick={() => setOpen(false)}>Keep it locked</Button>
        </div>
      </Dialog>
    </>
  );
}

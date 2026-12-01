"use client";

import { useActionState, useRef, useState } from "react";
import { Button, ConfirmDialog } from "@/components/ui";
import { discardDraftAction } from "../actions/discard-draft-action";
import { IDLE_ESIGNING_STATE } from "../_lib/esigning-idle-state";
import { EsigningMessage } from "./EsigningMessage";

// The Discard draft button opens a confirmation. A discarded draft leaves the list for good.
export function DiscardDraftForm({ envelopeId }: { envelopeId: string }) {
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(discardDraftAction, IDLE_ESIGNING_STATE);
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        Discard draft
      </Button>
      <ConfirmDialog
        open={open}
        title="Discard this draft?"
        confirmLabel="Discard draft"
        cancelLabel="Keep it"
        danger
        pending={pending}
        onConfirm={() => formRef.current?.requestSubmit()}
        onCancel={() => setOpen(false)}
      >
        <p className="mut">The draft, its signers and placed fields are removed. Nothing has been sent, so no one is told.</p>
        <form ref={formRef} action={formAction} className="stack">
          <input type="hidden" name="envelopeId" value={envelopeId} />
          <EsigningMessage state={state} />
        </form>
      </ConfirmDialog>
    </>
  );
}

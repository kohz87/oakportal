"use client";

import { useActionState, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { discardDraftAction } from "../actions/discard-draft-action";
import { IDLE_ESIGNING_STATE } from "../_lib/esigning-idle-state";
import { EsigningMessage } from "./EsigningMessage";

// The Discard draft button opens a confirmation. A discarded draft leaves the list for good.
export function DiscardDraftForm({ envelopeId }: { envelopeId: string }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(discardDraftAction, IDLE_ESIGNING_STATE);
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        Discard draft
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Discard this draft?">
        <h2>Discard this draft?</h2>
        <p className="mut">The draft, its signers and placed fields are removed. Nothing has been sent, so no one is told.</p>
        <form action={formAction} className="stack">
          <input type="hidden" name="envelopeId" value={envelopeId} />
          <EsigningMessage state={state} />
          <div className="acts">
            <Button onClick={() => setOpen(false)}>Keep it</Button>
            <Button type="submit" variant="danger" disabled={pending}>
              Discard draft
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}

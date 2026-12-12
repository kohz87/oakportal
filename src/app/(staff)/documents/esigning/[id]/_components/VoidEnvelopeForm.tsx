"use client";

import { useActionState, useEffect, useState } from "react";
import { Button, Dialog, Field, TextArea } from "@/components/ui";
import { voidEnvelopeAction } from "../actions/void-envelope-action";
import { IDLE_ESIGNING_STATE } from "../_lib/esigning-idle-state";
import { EsigningMessage } from "./EsigningMessage";

// The Void button opens a confirmation. Signatures already given stay in the audit trail.
export function VoidEnvelopeForm({ envelopeId }: { envelopeId: string }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(voidEnvelopeAction, IDLE_ESIGNING_STATE);
  useEffect(() => {
    if (state.ok && state.message) setOpen(false);
  }, [state]);
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        Void
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Void this envelope?">
        <h2>Void this envelope?</h2>
        <p className="mut">Signers can no longer sign it or see its documents. Signatures already given stay in the audit trail.</p>
        <form action={formAction} className="stack">
          <input type="hidden" name="envelopeId" value={envelopeId} />
          <details>
            <summary className="mut">Add a reason (optional)</summary>
            <Field label="Reason for voiding">
              <TextArea name="reason" maxLength={500} rows={2} />
            </Field>
          </details>
          <EsigningMessage state={state} />
          <div className="acts">
            <Button onClick={() => setOpen(false)}>Keep it</Button>
            <Button type="submit" variant="danger" disabled={pending}>
              Void envelope
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}

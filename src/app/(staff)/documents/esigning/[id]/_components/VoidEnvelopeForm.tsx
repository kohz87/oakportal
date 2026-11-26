"use client";

import { useActionState } from "react";
import { Button, Field, TextArea } from "@/components/ui";
import { voidEnvelopeAction } from "../actions/void-envelope-action";
import { IDLE_ESIGNING_STATE } from "../_lib/esigning-action-state";
import { EsigningMessage } from "./EsigningMessage";

// Voids the envelope after a reason is given. Signatures already given stay in the audit trail.
export function VoidEnvelopeForm({ envelopeId }: { envelopeId: string }) {
  const [state, formAction, pending] = useActionState(voidEnvelopeAction, IDLE_ESIGNING_STATE);
  return (
    <details>
      <summary className="btn d">Void</summary>
      <form action={formAction} className="stack">
        <input type="hidden" name="envelopeId" value={envelopeId} />
        <Field label="Reason for voiding">
          <TextArea name="reason" required maxLength={500} rows={2} />
        </Field>
        <p className="foot-note">Signers can no longer open it. Signatures already given stay in the audit trail.</p>
        <Button type="submit" variant="danger" disabled={pending}>
          Void envelope
        </Button>
        <EsigningMessage state={state} />
      </form>
    </details>
  );
}

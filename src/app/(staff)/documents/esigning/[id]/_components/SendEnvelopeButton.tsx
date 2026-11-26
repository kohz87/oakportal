"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { sendEnvelopeAction } from "../actions/send-envelope-action";
import { IDLE_ESIGNING_STATE } from "../_lib/esigning-action-state";
import { EsigningMessage } from "./EsigningMessage";

// Sends a draft: checks it and gives the first signers their links.
export function SendEnvelopeButton({ envelopeId }: { envelopeId: string }) {
  const [state, formAction, pending] = useActionState(sendEnvelopeAction, IDLE_ESIGNING_STATE);
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="envelopeId" value={envelopeId} />
      <Button type="submit" variant="primary" icon="send" disabled={pending}>
        Send for signing
      </Button>
      <EsigningMessage state={state} />
    </form>
  );
}

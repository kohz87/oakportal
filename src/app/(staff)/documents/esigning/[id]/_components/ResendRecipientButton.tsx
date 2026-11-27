"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { resendRecipientAction } from "../actions/resend-recipient-action";
import { IDLE_ESIGNING_STATE } from "../_lib/esigning-action-state";
import { EsigningMessage } from "./EsigningMessage";

// Sends a waiting signer their link again. The link they already have keeps working.
export function ResendRecipientButton({ envelopeId, recipientId }: { envelopeId: string; recipientId: string }) {
  const [state, formAction, pending] = useActionState(resendRecipientAction, IDLE_ESIGNING_STATE);
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="envelopeId" value={envelopeId} />
      <input type="hidden" name="recipientId" value={recipientId} />
      <Button type="submit" size="sm" icon="send" disabled={pending}>
        Send reminder
      </Button>
      <EsigningMessage state={state} />
    </form>
  );
}

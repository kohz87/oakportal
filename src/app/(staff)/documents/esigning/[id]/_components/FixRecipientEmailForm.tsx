"use client";

import { useActionState } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import { fixRecipientEmailAction } from "../actions/fix-recipient-email-action";
import { IDLE_ESIGNING_STATE } from "../_lib/esigning-action-state";
import { EsigningMessage } from "./EsigningMessage";

// Corrects a waiting signer's email and sends the link to the new address.
export function FixRecipientEmailForm({
  envelopeId,
  recipientId,
  currentEmail,
}: {
  envelopeId: string;
  recipientId: string;
  currentEmail: string | null;
}) {
  const [state, formAction, pending] = useActionState(fixRecipientEmailAction, IDLE_ESIGNING_STATE);
  return (
    <details>
      <summary className="btn sm">Fix and resend</summary>
      <form action={formAction} className="stack">
        <input type="hidden" name="envelopeId" value={envelopeId} />
        <input type="hidden" name="recipientId" value={recipientId} />
        <Field label="Email">
          <TextInput type="email" name="email" required defaultValue={currentEmail ?? ""} maxLength={254} />
        </Field>
        <Button type="submit" size="sm" icon="send" disabled={pending}>
          Fix and resend
        </Button>
        <EsigningMessage state={state} />
      </form>
    </details>
  );
}

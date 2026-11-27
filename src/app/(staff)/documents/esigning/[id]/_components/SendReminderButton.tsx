"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { remindSignersAction } from "../actions/remind-signers-action";
import { IDLE_ESIGNING_STATE } from "../_lib/esigning-action-state";
import { EsigningMessage } from "./EsigningMessage";

// Header button: sends every waiting signer a new link.
export function SendReminderButton({ envelopeId }: { envelopeId: string }) {
  const [state, formAction, pending] = useActionState(remindSignersAction, IDLE_ESIGNING_STATE);
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="envelopeId" value={envelopeId} />
      <Button type="submit" variant="primary" icon="send" disabled={pending}>
        Send reminder
      </Button>
      <EsigningMessage state={state} />
    </form>
  );
}

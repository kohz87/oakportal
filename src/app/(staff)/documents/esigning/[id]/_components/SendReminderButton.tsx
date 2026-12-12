"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { useToastedAction } from "../../../../_shared/use-toasted-action";
import { remindSignersAction } from "../actions/remind-signers-action";
import { IDLE_ESIGNING_STATE } from "../_lib/esigning-idle-state";

// Header button: emails every waiting signer their existing link again (each at most once an hour; links and access-code locks are untouched).
// The outcome shows as a toast, so a long note never stretches the button in the page header.
export function SendReminderButton({ envelopeId }: { envelopeId: string }) {
  const notify = useToastedAction(remindSignersAction, (result) => (result.ok ? (result.message ?? null) : result.error));
  const [, formAction, pending] = useActionState(notify, IDLE_ESIGNING_STATE);
  return (
    <form action={formAction}>
      <input type="hidden" name="envelopeId" value={envelopeId} />
      <Button type="submit" variant="primary" disabled={pending}>
        Send reminder
      </Button>
    </form>
  );
}

"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { useToastedAction } from "../../../../_shared/use-toasted-action";
import { sendEnvelopeAction } from "../actions/send-envelope-action";
import { IDLE_ESIGNING_STATE } from "../_lib/esigning-idle-state";

// Sends a draft (blocked, with the reason shown, until it has a document and a signer): checks it and gives the first signers their links. A refusal shows as a toast, so a long note never
// stretches the button in the page header.
export function SendEnvelopeButton({ envelopeId, blockedReason }: { envelopeId: string; blockedReason: string | null }) {
  const notify = useToastedAction(sendEnvelopeAction, (result) => (result.ok ? (result.message ?? null) : result.error));
  const [, formAction, pending] = useActionState(notify, IDLE_ESIGNING_STATE);
  return (
    <form action={formAction}>
      <input type="hidden" name="envelopeId" value={envelopeId} />
      <Button type="submit" variant="primary" icon="send" disabled={pending} reason={blockedReason ?? undefined}>
        Send for signing
      </Button>
    </form>
  );
}

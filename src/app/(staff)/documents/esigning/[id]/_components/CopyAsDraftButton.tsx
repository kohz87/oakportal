"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { copyEnvelopeAction } from "../actions/copy-envelope-action";
import { IDLE_ESIGNING_STATE } from "../_lib/esigning-idle-state";
import { EsigningMessage } from "./EsigningMessage";

// Starts a new draft from a closed or completed envelope. The old envelope is left as it was.
export function CopyAsDraftButton({ envelopeId, variant = "primary" }: { envelopeId: string; variant?: "primary" | "default" }) {
  const [state, formAction, pending] = useActionState(copyEnvelopeAction, IDLE_ESIGNING_STATE);
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="envelopeId" value={envelopeId} />
      <Button type="submit" variant={variant} disabled={pending}>
        Copy as new draft
      </Button>
      <EsigningMessage state={state} />
    </form>
  );
}

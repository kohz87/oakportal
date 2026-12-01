"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui";
import { envelopeHref } from "@/lib/links/envelope-href";
import type { ActionState } from "@/app/(staff)/_shared/action-result";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { sendForSigningAction } from "../actions/send-for-signing-action";

export function SendForSigningButton({ agreementId }: { agreementId: string }) {
  const [state, formAction, pending] = useActionState<ActionState<{ envelopeId: string }>, FormData>(sendForSigningAction, null);
  return (
    <form action={formAction} className="money-send">
      <input type="hidden" name="agreementId" value={agreementId} />
      <p className="foot-note">Creates a signing envelope with the letter and the signers. Nothing is sent to them yet.</p>
      <Button type="submit" variant="primary" disabled={pending} icon="pen">
        {pending ? "Preparing…" : "Prepare for signing"}
      </Button>
      {state?.ok ? (
        <p className="foot-note">
          Envelope ready. <Link href={envelopeHref(state.envelopeId)}>Open it to send</Link>.
        </p>
      ) : null}
      <FormError state={state} />
    </form>
  );
}

"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui";
import { envelopeHref } from "@/lib/links/envelope-href";
import type { ActionState } from "@/app/(staff)/_shared/action-result";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { useResultUntil } from "@/app/(staff)/_shared/use-result-until";
import { sendForSigningAction } from "../actions/send-for-signing-action";
import { AddJoinedButton } from "./AddJoinedButton";

// stamp: what the agreement says now (draft-stamp.ts); what a press said goes when that changes.
export function SendForSigningButton({ agreementId, stamp }: { agreementId: string; stamp: string }) {
  const [result, formAction, pending] = useActionState<ActionState<{ envelopeId: string }>, FormData>(sendForSigningAction, null);
  const state = useResultUntil(result, stamp);
  const joined = state?.ok === false ? (state.fieldErrors.joined ?? []) : [];
  return (
    <div className="money-send">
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
        <FormError state={state} shownKeys={["joined"]} />
        {joined.length > 0 ? (
          <Button type="submit" name="withoutJoined" value={JSON.stringify(joined)} disabled={pending}>
            Prepare without them
          </Button>
        ) : null}
      </form>
      {joined.length > 0 ? <AddJoinedButton key={joined.join()} agreementId={agreementId} names={joined} /> : null}
    </div>
  );
}

"use client";

import { MoreMenu } from "@/components/ui";
import { startTransition, useActionState, useState } from "react";
import { resendRecipientAction } from "../actions/resend-recipient-action";
import { unlockRecipientAction } from "../actions/unlock-recipient-action";
import { IDLE_ESIGNING_STATE } from "../_lib/esigning-action-state";
import { EsigningMessage } from "./EsigningMessage";
import { FixRecipientEmailForm } from "./FixRecipientEmailForm";

export interface SignerActionsMenuProps {
  envelopeId: string;
  recipientId: string;
  name: string;
  email: string | null;
  canRemind: boolean;
  locked: boolean;
}

// The "..." menu on a signer who has not signed yet: send the reminder, fix the email and resend, or unlock a signer who
// typed the access code wrong too many times (a resend does not lift that lock).
export function SignerActionsMenu({ envelopeId, recipientId, name, email, canRemind, locked }: SignerActionsMenuProps) {
  const [remindState, remind] = useActionState(resendRecipientAction, IDLE_ESIGNING_STATE);
  const [unlockState, unlock] = useActionState(unlockRecipientAction, IDLE_ESIGNING_STATE);
  const [fixing, setFixing] = useState(false);
  function run(dispatch: (formData: FormData) => void) {
    const formData = new FormData();
    formData.set("envelopeId", envelopeId);
    formData.set("recipientId", recipientId);
    startTransition(() => dispatch(formData));
  }
  return (
    <>
      <MoreMenu label={"More for " + name}>
        {(close) => (
          <>
            {canRemind ? (
              <button type="button" onClick={() => { close(); run(remind); }}>
                Send reminder
              </button>
            ) : null}
            <button type="button" onClick={() => { close(); setFixing(true); }}>
              Fix and resend
            </button>
            {locked ? (
              <button type="button" onClick={() => { close(); run(unlock); }}>
                Unlock signer
              </button>
            ) : null}
          </>
        )}
      </MoreMenu>
      <EsigningMessage state={remindState} />
      <EsigningMessage state={unlockState} />
      <FixRecipientEmailForm open={fixing} onClose={() => setFixing(false)} envelopeId={envelopeId} recipientId={recipientId} currentEmail={email} />
    </>
  );
}

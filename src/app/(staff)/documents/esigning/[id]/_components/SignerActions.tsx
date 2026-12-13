"use client";

import { startTransition, useActionState, useState } from "react";
import { Button, ConfirmDialog, MoreMenu } from "@/components/ui";
import { useToastedAction } from "../../../../_shared/use-toasted-action";
import { IDLE_ESIGNING_STATE } from "../_lib/esigning-idle-state";
import type { SigningLinkRowState } from "../_lib/signing-link-row-state";
import { useSignerLinkCopy } from "../_lib/use-signer-link-copy";
import { resendRecipientAction } from "../actions/resend-recipient-action";
import { sendNewLinkAction } from "../actions/send-new-link-action";
import { unlockRecipientAction } from "../actions/unlock-recipient-action";
import { FixRecipientEmailForm } from "./FixRecipientEmailForm";
import { ManualLinkDialog } from "./ManualLinkDialog";

export interface SignerActionsProps {
  envelopeId: string;
  signer: { id: string; name: string; email: string | null; locked: boolean; remindAfter: string | null };
  row: SigningLinkRowState;
  /** Email delivery and the signer has an address: the link can be emailed. */
  emails: boolean;
  /** Notified or viewed: still to sign. */
  waiting: boolean;
  /** Someone must sign before them. */
  turnHeld: boolean;
  /** Their last signing email failed, may have failed, or never left: copying the link comes first. */
  mailProblem: boolean;
  /** The page's sendsBy, forwarded to the fix-email form. */
  deliveryMethod: string;
}

// The actions on one signer's row: one visible button (Send again for an emailed waiting signer, else Copy link; Copy link also
// when their email did not arrive) and a "More for X" menu with the rest. Signed and declined signers have no actions, except
// Unlock for a signed signer whose code is locked. Outcomes
// are toasts and dialogs sit outside the menu: the table cell never wraps, and closing the menu must not lose them.
export function SignerActions({ envelopeId, signer, row, emails, waiting, turnHeld, mailProblem, deliveryMethod }: SignerActionsProps) {
  const resend = useToastedAction(resendRecipientAction, (result) => (result.ok ? (result.message ?? null) : result.error));
  const sendNew = useToastedAction(sendNewLinkAction, (result) => (result.ok ? (result.message ?? null) : result.error));
  const unlockNow = useToastedAction(unlockRecipientAction, (result) => (result.ok ? (result.message ?? null) : result.error));
  const [, remind] = useActionState(resend, IDLE_ESIGNING_STATE);
  const [, newLink] = useActionState(sendNew, IDLE_ESIGNING_STATE);
  const [, unlock] = useActionState(unlockNow, IDLE_ESIGNING_STATE);
  const link = useSignerLinkCopy(envelopeId, signer.id, signer.name);
  const [asking, setAsking] = useState(false);
  const [fixing, setFixing] = useState(false);
  // A signer who has signed has one possible action: lifting a code lock that keeps them from their files.
  const signed = row.kind === "signed";
  if ((signed && !signer.locked) || row.kind === "declined") return null;

  const run = (dispatch: (formData: FormData) => void) => {
    const formData = new FormData();
    formData.set("envelopeId", envelopeId);
    formData.set("recipientId", signer.id);
    startTransition(() => dispatch(formData));
  };
  const sendAgain = waiting && emails;
  const sendInRow = sendAgain && !mailProblem;
  const copyInRow = row.kind === "copy" && !sendInRow;
  const later = signer.remindAfter ? "Can be sent again after " + signer.remindAfter : undefined;

  return (
    <>
      <span className="row-acts">
        {sendInRow ? (
          <Button type="button" size="sm" icon="send" aria-label={"Send again to " + signer.name} reason={later} onClick={() => setAsking(true)}>
            Send again
          </Button>
        ) : copyInRow ? (
          <Button type="button" size="sm" icon="copy" aria-label={"Copy link for " + signer.name} disabled={link.pending} onClick={link.copy}>
            Copy link
          </Button>
        ) : null}
        <MoreMenu label={"More for " + signer.name}>
          {(close) => (
            <>
              {row.kind === "copy" && !copyInRow ? (
                <button
                  type="button"
                  onClick={() => {
                    close();
                    link.copy();
                  }}
                >
                  Copy link
                </button>
              ) : null}
              {sendAgain && !sendInRow ? (
                <button
                  type="button"
                  disabled={later !== undefined}
                  onClick={() => {
                    close();
                    setAsking(true);
                  }}
                >
                  {later ? "Send again (after " + signer.remindAfter + ")" : "Send again"}
                </button>
              ) : null}
              {row.kind === "unavailable" && row.recovery === "new-link" ? (
                <button
                  type="button"
                  onClick={() => {
                    close();
                    run(newLink);
                  }}
                >
                  {emails ? "Email new link" : "Make new link"}
                </button>
              ) : null}
              {signed ? null : (
                <button
                  type="button"
                  onClick={() => {
                    close();
                    setFixing(true);
                  }}
                >
                  Fix email
                </button>
              )}
              {signer.locked ? (
                <button
                  type="button"
                  onClick={() => {
                    close();
                    run(unlock);
                  }}
                >
                  Unlock
                </button>
              ) : null}
            </>
          )}
        </MoreMenu>
      </span>
      <ConfirmDialog
        open={asking}
        title="Send the link again"
        confirmLabel="Send again"
        onConfirm={() => {
          setAsking(false);
          run(remind);
        }}
        onCancel={() => setAsking(false)}
      >
        <p>{signer.name + " will be emailed at " + (signer.email ?? "no address") + " with the link they already have."}</p>
      </ConfirmDialog>
      {link.manual ? <ManualLinkDialog name={signer.name} url={link.manual} onClose={link.dismiss} /> : null}
      {fixing ? (
        <FixRecipientEmailForm
          open
          onClose={() => setFixing(false)}
          envelopeId={envelopeId}
          recipientId={signer.id}
          name={signer.name}
          currentEmail={signer.email}
          deliveryMethod={deliveryMethod}
          waiting={waiting}
          turnHeld={turnHeld}
        />
      ) : null}
    </>
  );
}

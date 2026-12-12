"use client";

import { ConfirmDialog, MoreMenu } from "@/components/ui";
import { startTransition, useActionState, useState } from "react";
import { resendRecipientAction } from "../actions/resend-recipient-action";
import { unlockRecipientAction } from "../actions/unlock-recipient-action";
import { IDLE_ESIGNING_STATE } from "../_lib/esigning-idle-state";
import { EsigningMessage } from "./EsigningMessage";
import { FixRecipientEmailForm } from "./FixRecipientEmailForm";
import type { IssuedMenuItem } from "./issued-menu-item";

export interface MenuSigner {
  id: string;
  name: string;
  email: string | null;
  canRemind: boolean;
  locked: boolean;
  /** When the signer can next be reminded, as text; null means now. */
  remindAfter: string | null;
}

export interface EnvelopeMoreMenuProps {
  envelopeId: string;
  /** How a link reaches a signer: "EMAIL" sends it, anything else is copied by staff. */
  deliveryMethod: string;
  /** Every issued file (signed copy or certificate), with its version. */
  items: IssuedMenuItem[];
  /** The signers who have not signed yet; each gets its own items, labelled with the signer's name. */
  signers: MenuSigner[];
}

// The one "…" in the envelope header: the issued files, and for each signer still to sign: send the reminder (email delivery,
// after a confirmation) or go to the copy button of their link, fix the email and resend, or unlock a signer who typed the access code wrong too many times (a resend does not lift that lock).
export function EnvelopeMoreMenu({ envelopeId, deliveryMethod, items, signers }: EnvelopeMoreMenuProps) {
  const [remindState, remind] = useActionState(resendRecipientAction, IDLE_ESIGNING_STATE);
  const [unlockState, unlock] = useActionState(unlockRecipientAction, IDLE_ESIGNING_STATE);
  const [fixing, setFixing] = useState<MenuSigner | null>(null);
  const [reminding, setReminding] = useState<MenuSigner | null>(null);
  if (items.length === 0 && signers.length === 0) return null;
  function run(dispatch: (formData: FormData) => void, recipientId: string) {
    const formData = new FormData();
    formData.set("envelopeId", envelopeId);
    formData.set("recipientId", recipientId);
    startTransition(() => dispatch(formData));
  }
  return (
    <>
      <MoreMenu label="More actions">
        {(close) => (
          <>
            {items.map((item) => (
              <a key={item.id} href={item.href} title={item.title} aria-label={item.fullName}>
                {item.label}
              </a>
            ))}
            {signers.map((signer) => (
              <span key={signer.id} className="stack">
                {signer.canRemind && deliveryMethod === "EMAIL" && signer.email ? (
                  <button type="button" disabled={signer.remindAfter !== null} onClick={() => { close(); setReminding(signer); }}>
                    Send reminder to {signer.name}
                    {signer.remindAfter ? " (after " + signer.remindAfter + ")" : ""}
                  </button>
                ) : null}
                {signer.canRemind && !(deliveryMethod === "EMAIL" && signer.email) ? (
                  <a href="#signing-links" onClick={close}>
                    Copy link for {signer.name} (in Signing links)
                  </a>
                ) : null}
                <button type="button" onClick={() => { close(); setFixing(signer); }}>
                  {deliveryMethod === "EMAIL" && signer.canRemind ? "Fix email and resend for " : "Fix email for "}
                  {signer.name}
                </button>
                {signer.locked ? (
                  <button type="button" onClick={() => { close(); run(unlock, signer.id); }}>
                    Unlock {signer.name}
                  </button>
                ) : null}
              </span>
            ))}
          </>
        )}
      </MoreMenu>
      <ConfirmDialog
        open={reminding !== null}
        title="Send a reminder"
        confirmLabel="Send reminder"
        onConfirm={() => {
          if (reminding) run(remind, reminding.id);
          setReminding(null);
        }}
        onCancel={() => setReminding(null)}
      >
        <p>{reminding ? reminding.name + " will be emailed at " + reminding.email + " with the link they already have." : ""}</p>
      </ConfirmDialog>
      <EsigningMessage state={remindState} />
      <EsigningMessage state={unlockState} />
      {fixing ? (
        <FixRecipientEmailForm
          open
          onClose={() => setFixing(null)}
          envelopeId={envelopeId}
          recipientId={fixing.id}
          name={fixing.name}
          currentEmail={fixing.email}
          deliveryMethod={deliveryMethod}
          waiting={fixing.canRemind}
        />
      ) : null}
    </>
  );
}

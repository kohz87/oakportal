"use client";

import { startTransition, useActionState, type ReactNode } from "react";
import { Button, ListRow } from "@/components/ui";
import { IDLE_ESIGNING_STATE } from "../_lib/esigning-idle-state";
import type { SigningLinkRowState } from "../_lib/signing-link-row-state";
import { sendNewLinkAction } from "../actions/send-new-link-action";
import { CopyLinkButton } from "./CopyLinkButton";
import { EsigningMessage } from "./EsigningMessage";

// One signer's row in Signing links: copy their link, say who they are waiting for, say they signed, or offer the recovery.
// It gets only what it shows: no email or address is sent to the browser for this card.
export function SigningLinkRow({
  envelopeId,
  signer,
  row,
  emailsLink,
}: {
  envelopeId: string;
  signer: { id: string; name: string; role: string | null; sessionVersion: number };
  row: SigningLinkRowState;
  /** A new link is emailed to this signer; otherwise staff hand it over. */
  emailsLink: boolean;
}) {
  const [state, dispatch, pending] = useActionState(sendNewLinkAction, IDLE_ESIGNING_STATE);
  const role = signer.role ?? "Signer";
  const send = () => {
    const formData = new FormData();
    formData.set("envelopeId", envelopeId);
    formData.set("recipientId", signer.id);
    startTransition(() => dispatch(formData));
  };
  let subtitle: string = role;
  let right: ReactNode = null;
  if (row.kind === "copy") {
    right = <CopyLinkButton key={signer.id + ":" + signer.sessionVersion} envelopeId={envelopeId} recipientId={signer.id} name={signer.name} />;
  } else if (row.kind === "signed") {
    right = <span className="esg-muted-small">Signed</span>;
  } else if (row.kind === "declined") {
    right = <span className="esg-muted-small">Declined</span>;
  } else if (row.kind === "waiting") {
    right = <span className="esg-muted-small">{row.text}</span>;
  } else {
    subtitle = role + " · Link unavailable";
    if (row.recovery === "new-link") {
      subtitle += " · A new link replaces any sent before";
      right = (
        <Button type="button" className="esg-copy-btn" size="sm" disabled={pending} onClick={send}>
          {(emailsLink ? "Email a new link to " : "Make a new link for ") + signer.name}
        </Button>
      );
    } else {
      subtitle += row.recovery === "void" ? " · Void this envelope and send a new one" : " · Their link opens after another signer signs";
    }
  }
  return (
    // A fragment, not a wrapper: the row stays a direct child of the list, which draws the dividers.
    <>
      <ListRow className="esg-link-row" title={signer.name} subtitle={subtitle} right={right} />
      {/* The result of "new link" is out of date once the signer has answered. */}
      {row.kind === "signed" || row.kind === "declined" ? null : <EsigningMessage state={state} />}
    </>
  );
}

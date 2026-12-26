"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ButtonLink, useToast } from "@/components/ui";
import { actionFailureText } from "../../../_shared/action-failure-text";
import { finaliseGeneratedAction } from "../../generated/[id]/actions/finalise-generated-action";

export interface DraftNextStepsProps {
  documentId: string;
  isDraft: boolean;
  /** Saves what is not saved yet; false when that did not work. */
  leave: () => Promise<boolean>;
  /** An envelope of all the company's documents, which finalises them; null when a finalised document is sent by itself. */
  envelope: { busy: boolean; make: () => Promise<void> } | null;
  /** This person may make envelopes. */
  canSend: boolean;
}

const ENVELOPE = "Create envelope in e-signing";

// What follows on Save for a made document: it is finalised, and goes on to e-signing. What is not saved yet is saved first.
export function DraftNextSteps({ documentId, isDraft, leave, envelope, canSend }: DraftNextStepsProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const first = async (then: () => Promise<void>) => {
    setBusy(true);
    try {
      if (await leave()) await then();
    } finally {
      setBusy(false);
    }
  };
  const finalise = async () => {
    const form = new FormData();
    form.set("documentId", documentId);
    const result = await finaliseGeneratedAction(null, form).catch(() => null);
    if (!result?.ok) return toast(actionFailureText(result) ?? "Oakportal could not be reached. Try again.");
    toast("Finalised. Its PDF is in the vault.");
    router.refresh();
  };
  const primary = isDraft ? "default" : "primary";
  return (
    <>
      {isDraft ? (
        <Button icon="lock" disabled={busy || envelope?.busy} onClick={() => void first(finalise)}>
          Finalise
        </Button>
      ) : null}
      {!canSend ? null : envelope ? (
        <Button variant={primary} disabled={busy || envelope.busy} title="Finalises the documents of this company. Nothing is sent." onClick={() => void first(envelope.make)}>
          {envelope.busy ? "Creating…" : ENVELOPE}
        </Button>
      ) : isDraft ? (
        <Button reason="Finalise it first">{ENVELOPE}</Button>
      ) : (
        <ButtonLink variant={primary} href={"/documents/esigning/new?generated=" + documentId + "&back=" + encodeURIComponent("/documents/generated/" + documentId)}>
          {ENVELOPE}
        </ButtonLink>
      )}
    </>
  );
}

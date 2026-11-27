"use client";

import { useActionState, useEffect } from "react";
import { Button, Dialog, Field, TextInput, useToast } from "@/components/ui";
import { fixRecipientEmailAction } from "../actions/fix-recipient-email-action";
import { IDLE_ESIGNING_STATE } from "../_lib/esigning-action-state";
import { EsigningMessage } from "./EsigningMessage";

export interface FixRecipientEmailFormProps {
  open: boolean;
  onClose: () => void;
  envelopeId: string;
  recipientId: string;
  currentEmail: string | null;
}

// A dialog that corrects a waiting signer's email and sends the link to the new address.
export function FixRecipientEmailForm({ open, onClose, envelopeId, recipientId, currentEmail }: FixRecipientEmailFormProps) {
  const [state, formAction, pending] = useActionState(fixRecipientEmailAction, IDLE_ESIGNING_STATE);
  const { toast } = useToast();
  useEffect(() => {
    if (state.ok && state.message) {
      toast(state.message);
      onClose();
    }
  }, [state, onClose, toast]);
  return (
    <Dialog open={open} onClose={onClose} label="Fix and resend">
      <h2>Fix and resend</h2>
      <form action={formAction} className="stack">
        <input type="hidden" name="envelopeId" value={envelopeId} />
        <input type="hidden" name="recipientId" value={recipientId} />
        <Field label="Email">
          <TextInput type="email" name="email" required defaultValue={currentEmail ?? ""} maxLength={254} />
        </Field>
        <EsigningMessage state={state} />
        <div className="acts">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" icon="send" disabled={pending}>
            Fix and resend
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

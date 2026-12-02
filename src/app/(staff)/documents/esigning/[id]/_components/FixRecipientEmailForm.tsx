"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useEffect } from "react";
import { Button, Dialog, Field, TextInput, useToast } from "@/components/ui";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { fixRecipientEmailAction } from "../actions/fix-recipient-email-action";
import { IDLE_ESIGNING_STATE } from "../_lib/esigning-idle-state";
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
  const { state, blocked, formProps } = useKeptForm(fixRecipientEmailAction, IDLE_ESIGNING_STATE);
  const { toast } = useToast();
  useEffect(() => {
    if (state.ok && state.message) {
      toast(state.message);
      onClose();
    }
  }, [state, onClose, toast]);
  // Only an error keyed to the email goes under the email box; anything else is the line for the whole form.
  const emailErrors = state.ok ? undefined : state.fieldErrors.email;
  return (
    <Dialog open={open} onClose={onClose} label="Fix and resend">
      <h2>Fix and resend</h2>
      <form {...formProps} className="stack">
        <input type="hidden" name="envelopeId" value={envelopeId} />
        <input type="hidden" name="recipientId" value={recipientId} />
        <Field label="Email">
          <TextInput type="email" name="email" required defaultValue={currentEmail ?? ""} maxLength={254} aria-invalid={emailErrors ? true : undefined} />
          <FieldMessages name="email" messages={emailErrors} />
        </Field>
        {state.ok || !emailErrors ? <EsigningMessage state={state} /> : null}
        <div className="acts">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" icon="send" disabled={blocked}>
            Fix and resend
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

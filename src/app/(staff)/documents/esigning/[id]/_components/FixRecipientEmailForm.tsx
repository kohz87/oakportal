"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { Button, Dialog, Field, TextInput } from "@/components/ui";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { fixRecipientEmailAction } from "../actions/fix-recipient-email-action";
import { IDLE_ESIGNING_STATE } from "../_lib/esigning-idle-state";
import { fixEmailEffectText } from "../_lib/fix-email-effect-text";
import { CopyLinkButton } from "./CopyLinkButton";
import { EsigningMessage } from "./EsigningMessage";

export interface FixRecipientEmailFormProps {
  open: boolean;
  onClose: () => void;
  envelopeId: string;
  recipientId: string;
  name: string;
  currentEmail: string | null;
  deliveryMethod: string;
  /** The signer may sign now, so a link goes to them (by email or by hand). */
  waiting: boolean;
  /** Someone must sign before them; false when a signer who is not waiting simply has had no link. */
  turnHeld?: boolean;
}

// A dialog that corrects a waiting signer's email. It says first what will happen, and afterwards what did: the result stays until
// Done, with a copy button when the link has to be handed over.
export function FixRecipientEmailForm({ open, onClose, envelopeId, recipientId, name, currentEmail, deliveryMethod, waiting, turnHeld }: FixRecipientEmailFormProps) {
  const { state, blocked, formProps } = useKeptForm(fixRecipientEmailAction, IDLE_ESIGNING_STATE);
  const done = state.ok && state.message ? state : null;
  // Only an error keyed to the email goes under the email box; anything else is the line for the whole form.
  const emailErrors = state.ok ? undefined : state.fieldErrors.email;
  const title = "Fix email for " + name;
  return (
    <Dialog open={open} onClose={onClose} label={title} keepWhenTyped={done !== null}>
      <h2>{title}</h2>
      {done ? (
        <div className="stack form-gap">
          <EsigningMessage state={done} />
          {done.copy ? (
            <CopyLinkButton envelopeId={envelopeId} recipientId={done.copy.recipientId} name={name} label={done.copy.label} size="md" />
          ) : null}
          <div className="acts">
            <Button onClick={onClose}>Done</Button>
          </div>
        </div>
      ) : (
        <form {...formProps} className="stack">
          <input type="hidden" name="envelopeId" value={envelopeId} />
          <input type="hidden" name="recipientId" value={recipientId} />
          <p className="foot-note">{fixEmailEffectText(name, deliveryMethod, waiting, turnHeld)}</p>
          <Field label="Email">
            <TextInput type="email" name="email" required defaultValue={currentEmail ?? ""} maxLength={254} aria-invalid={emailErrors ? true : undefined} />
            <FieldMessages name="email" messages={emailErrors} />
          </Field>
          {state.ok || !emailErrors ? <EsigningMessage state={state} /> : null}
          <div className="acts">
            <Button onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="primary" icon="send" disabled={blocked}>
              {deliveryMethod === "EMAIL" && waiting ? "Fix and resend" : "Save email"}
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}

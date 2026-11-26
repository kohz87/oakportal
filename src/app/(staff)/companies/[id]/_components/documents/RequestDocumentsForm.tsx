"use client";

import { useActionState, useEffect } from "react";
import { Button, Field, SelectInput, TextArea, TextInput } from "@/components/ui";
import type { RequestContact } from "@/server/requests/list-request-contacts";
import type { ActionState } from "../../../../_shared/action-result";
import { createDocumentRequestAction } from "../../actions/create-document-request-action";
import { FieldErrorText } from "../FieldErrorText";
import { formErrorText } from "../form-error-text";
import { formErrors } from "../form-errors";
import { FormMessage } from "../FormMessage";
import { DEFAULT_CHECKED_ITEMS, DEFAULT_REQUEST_MESSAGE, REQUEST_ITEM_OPTIONS } from "./request-item-options";

const REMINDER_OPTIONS = [
  { value: "3", label: "Every 3 days" },
  { value: "7", label: "Weekly" },
  { value: "0", label: "No reminders" },
];

export interface RequestDocumentsFormProps {
  companyId: string;
  contacts: RequestContact[];
  onDone: () => void;
}

// The request form: who gets the link, what is needed, when it is due and how often to remind. Sending creates and sends it.
export function RequestDocumentsForm({ companyId, contacts, onDone }: RequestDocumentsFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(createDocumentRequestAction, null);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = formErrors(state);
  const noRecipients = contacts.length === 0;
  return (
    <form action={formAction} className="co-form">
      <h2>Request documents</h2>
      <p className="foot-note">
        The client gets a secure link. Whatever they upload goes straight into this client’s vault, linked to this
        request, ready for review.
      </p>
      <input type="hidden" name="companyId" value={companyId} />
      <fieldset className="fs">
        <legend>Send to</legend>
        {contacts.map((contact, index) => (
          <label className="tgl" key={contact.contactId}>
            <input type="checkbox" name="contactId" value={contact.contactId} defaultChecked={index === 0} />
            <span>
              <b>{contact.name}</b>
              <span>{contact.email}</span>
            </span>
          </label>
        ))}
        {noRecipients ? (
          <p className="foot-note">No contacts with an email address for this client yet. Add one in Contacts.</p>
        ) : null}
        <FieldErrorText errors={errors.recipientContactIds} />
      </fieldset>
      <fieldset className="fs">
        <legend>What you need</legend>
        {REQUEST_ITEM_OPTIONS.map((title, index) => (
          <label className="tgl" key={title}>
            <input type="checkbox" name="item" value={title} defaultChecked={index < DEFAULT_CHECKED_ITEMS} />
            <span>
              <b>{title}</b>
            </span>
          </label>
        ))}
        <Field label="Anything else">
          <TextInput name="otherItem" maxLength={200} placeholder="For example: signed AGM minutes" />
        </Field>
        <FieldErrorText errors={errors.items} />
      </fieldset>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12 }}>
        <Field label="Due">
          <TextInput type="date" name="dueDate" />
        </Field>
        <Field label="Reminders">
          <SelectInput name="reminderIntervalDays" options={REMINDER_OPTIONS} defaultValue="3" />
        </Field>
      </div>
      <FieldErrorText errors={errors.dueDate} />
      <Field label="Message">
        <TextArea name="message" rows={4} defaultValue={DEFAULT_REQUEST_MESSAGE} />
      </Field>
      <FieldErrorText errors={errors.message} />
      <div className="co-actions">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" icon="send" disabled={pending || noRecipients}>
          Send request
        </Button>
      </div>
      <FormMessage message={formErrorText(state)} />
    </form>
  );
}

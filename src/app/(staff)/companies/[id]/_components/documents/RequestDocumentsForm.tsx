"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useEffect } from "react";
import { Button, Field, SelectInput, TextArea, TextInput } from "@/components/ui";
import type { RequestContact } from "@/server/requests/list-request-contacts";
import type { ActionState } from "../../../../_shared/action-result";
import { createDocumentRequestAction } from "../../actions/create-document-request-action";
import { FieldErrorText } from "../FieldErrorText";
import { formErrorText } from "../form-error-text";
import { formErrors } from "../form-errors";
import { FormMessage } from "../FormMessage";
import { DEFAULT_REQUEST_MESSAGE, REQUEST_ITEM_OPTIONS } from "./request-item-options";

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
  // useKeptForm: when nothing is picked and the server says so, the due date, message and ticks stay as typed.
  const { state, blocked, formProps } = useKeptForm<ActionState>(createDocumentRequestAction, null, "Request sent");
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = formErrors(state);
  const noRecipients = contacts.length === 0;
  return (
    <form {...formProps} className="co-form">
      <h2>Request documents</h2>
      <p className="foot-note">
        The client gets a secure link. Whatever they upload goes straight into this client’s vault, linked to this
        request, ready for review.
      </p>
      <input type="hidden" name="companyId" value={companyId} />
      <fieldset className="fs">
        <legend>Send to (choose at least one)</legend>
        {contacts.map((contact) => (
          <label className="tgl" key={contact.contactId}>
            <input type="checkbox" name="contactId" value={contact.contactId} />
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
        <legend>What you need (choose at least one)</legend>
        {REQUEST_ITEM_OPTIONS.map((title) => (
          <label className="tgl" key={title}>
            <input type="checkbox" name="item" value={title} />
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
      <div className="grid min-160 co-gap12">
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
      <div className="acts end">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" icon="send" disabled={blocked || noRecipients}>
          Send request
        </Button>
      </div>
      <FormMessage message={formErrorText(state, ["recipientContactIds", "items", "dueDate", "message"])} />
    </form>
  );
}

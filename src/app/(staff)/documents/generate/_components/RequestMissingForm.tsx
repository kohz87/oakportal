"use client";

import { useEffect, useState } from "react";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { Button, Field, TextArea } from "@/components/ui";
import type { RequestContact } from "@/server/requests/list-request-contacts";
import type { ActionState } from "../../../_shared/action-result";
import { FormError } from "../../../_shared/FormError";
import { createDocumentRequestAction } from "../../../companies/[id]/actions/create-document-request-action";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import { missingKeyLabel } from "../_lib/missing-key-label";
import { loadRequestContactsAction } from "../actions/load-request-contacts-action";

export interface RequestMissingFormProps {
  companyId: string;
  companyName: string;
  keys: string[];
  onSent: () => void;
  onCancel: () => void;
}

// The company's document request, prefilled with what the drafts are missing. It is the same request the company page sends.
export function RequestMissingForm({ companyId, companyName, keys, onSent, onCancel }: RequestMissingFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(createDocumentRequestAction, null);
  const [contacts, setContacts] = useState<RequestContact[] | null>(null);
  useEffect(() => {
    void loadRequestContactsAction(companyId).then((result) => setContacts(result.ok ? result.contacts : []));
  }, [companyId]);
  useEffect(() => {
    if (state?.ok) onSent();
  }, [state, onSent]);
  const message =
    "Hi, to finish your documents we still need the details below. Please upload them or reply with the information. Thank you!";
  return (
    <form {...formProps} className="co-form">
      <h2>Request missing items from {companyName}</h2>
      <input type="hidden" name="companyId" value={companyId} />
      {/* No automatic client reminders from here: there is no setting for them on this form. */}
      <input type="hidden" name="reminderIntervalDays" value="0" />
      <fieldset className="fs">
        <legend>Send to</legend>
        {contacts === null ? <p className="foot-note">Loading contacts…</p> : null}
        {contacts?.map((contact, index) => (
          <label className="tgl" key={contact.contactId}>
            <input type="checkbox" name="contactId" value={contact.contactId} defaultChecked={index === 0} />
            <span>
              <b>{contact.name}</b>
              <span>{contact.emailCompany ? contact.email + " · " + contact.emailCompany : contact.email}</span>
            </span>
          </label>
        ))}
        {contacts?.length === 0 ? <p className="foot-note">No contacts with an email address for this client yet. Add one in Contacts.</p> : null}
      </fieldset>
      <fieldset className="fs">
        <legend>What you need</legend>
        {keys.map((key) => (
          <label className="tgl" key={key}>
            <input type="checkbox" name="item" value={"Details for: " + missingKeyLabel(key, ruleFieldLabel)} defaultChecked />
            <span>
              <b>{missingKeyLabel(key, ruleFieldLabel)}</b>
            </span>
          </label>
        ))}
      </fieldset>
      <Field label="Message">
        <TextArea name="message" rows={3} defaultValue={message} />
      </Field>
      <div className="co-actions">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" icon="send" disabled={blocked || !contacts || contacts.length === 0}>
          Send request
        </Button>
      </div>
      <FormError state={state} />
    </form>
  );
}

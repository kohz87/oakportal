"use client";

import { useActionState, useState } from "react";
import { ButtonLink, Card, ChipGroup } from "@/components/ui";
import type { FormAction, ActionState } from "../../_shared/action-result";
import { ContactContactFields } from "./ContactContactFields";
import type { ContactFormInitial } from "./contact-form-initial";
import { ContactIdentityFields } from "./ContactIdentityFields";

export interface ContactFormProps {
  mode: "create" | "edit";
  action: FormAction;
  initial?: ContactFormInitial;
  cancelHref: string;
}

const TYPE_OPTIONS = [
  { value: "INDIVIDUAL", label: "Individual" },
  { value: "CORPORATE", label: "Corporate" },
];

// Shared form for adding and editing a contact. The action redirects on success; errors show inline.
export function ContactForm({ mode, action, initial, cancelHref }: ContactFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, null);
  const [contactType, setContactType] = useState<string>(initial?.contactType ?? "INDIVIDUAL");
  const [purposes, setPurposes] = useState<string[]>([]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  const corporate = contactType === "CORPORATE";
  return (
    <form action={formAction}>
      {initial ? <input type="hidden" name="contactId" value={initial.contactId} /> : null}
      <input type="hidden" name="contactType" value={contactType} />
      {mode === "create"
        ? purposes.map((purpose) => <input key={purpose} type="hidden" name="purposes" value={purpose} />)
        : null}
      <div className="grid">
        <Card title="Contact type">
          <ChipGroup options={TYPE_OPTIONS} value={contactType} onChange={setContactType} label="Contact type" />
        </Card>
        <Card title={corporate ? "Organisation" : "Personal information"}>
          <ContactIdentityFields contactType={contactType} initial={initial} errors={errors} />
        </Card>
        {mode === "create" ? (
          <Card title="Contact details">
            <ContactContactFields errors={errors} purposes={purposes} onPurposesChange={setPurposes} />
          </Card>
        ) : null}
      </div>
      <div className="acts contact-actions-end contact-section-gap">
        {state && !state.ok ? <p className="contact-error" role="alert">{state.error}</p> : null}
        <ButtonLink href={cancelHref}>Cancel</ButtonLink>
        <button type="submit" className="btn p" disabled={pending}>
          {mode === "create" ? "Create contact" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

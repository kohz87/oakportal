"use client";

import { useActionState, useId, useState } from "react";
import { ButtonLink, Card, ChipGroup, StatRow } from "@/components/ui";
import type { FormAction, ActionState } from "../../_shared/action-result";
import { formSummaryText } from "../../_shared/form-summary-text";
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
  const hintId = useId();
  const errors = state && !state.ok ? state.fieldErrors : {};
  const corporate = contactType === "CORPORATE";
  const actions = (
    <div className="acts end">
      {formSummaryText(state, mode === "create" ? ["fullName", "nationality", "identificationType", "idNumber", "email", "phone"] : ["fullName", "nationality", "identificationType", "idNumber"]) ? <p className="form-error" role="alert">{formSummaryText(state, mode === "create" ? ["fullName", "nationality", "identificationType", "idNumber", "email", "phone"] : ["fullName", "nationality", "identificationType", "idNumber"])}</p> : null}
      <ButtonLink href={cancelHref}>Cancel</ButtonLink>
      <button type="submit" className="btn p" disabled={pending}>
        {mode === "create" ? "Create contact" : "Save changes"}
      </button>
    </div>
  );
  return (
    <form action={formAction}>
      {initial ? <input type="hidden" name="contactId" value={initial.contactId} /> : null}
      <input type="hidden" name="contactType" value={contactType} />
      <StatRow min={340}>
        <Card title="Contact type" className="contact-type-card">
          <ChipGroup options={TYPE_OPTIONS} value={contactType} onChange={setContactType} label="Contact type" describedBy={hintId} />
          <p id={hintId} className="mut contact-type-hint">
            {corporate
              ? "A company or organisation, such as a corporate shareholder."
              : "A person, such as a director or shareholder."}{" "}
            {mode === "edit" ? "Changing the type resets nationality and ID type and clears the saved ID number (and the company name when switching to an individual); type a new one if you have it." : "The fields below follow your choice."}
          </p>
        </Card>
        <Card title={corporate ? "Organisation" : "Personal information"}>
          <ContactIdentityFields contactType={contactType} initial={initial} errors={errors} />
          {mode === "edit" ? actions : null}
        </Card>
        {mode === "create" ? (
          <Card title="Contact details">
            <ContactContactFields errors={errors} />
            {actions}
          </Card>
        ) : null}
      </StatRow>
    </form>
  );
}

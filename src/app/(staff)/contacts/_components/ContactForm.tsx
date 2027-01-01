"use client";

import { useId, useState } from "react";
import { ButtonLink, Card, ChipGroup, StatRow, UnsavedChangesGuard, useDirtyForm } from "@/components/ui";
import type { ResponseContact } from "@/server/contacts/from-response/response-contact";
import type { FormAction, ActionState } from "../../_shared/action-result";
import { FormSummary } from "../../_shared/FormSummary";
import { useKeptForm } from "../../_shared/use-kept-form";
import { readPossibleMatches } from "../actions/read-possible-matches";
import { ContactContactFields } from "./ContactContactFields";
import type { ContactFormInitial } from "./contact-form-initial";
import { ContactIdentityFields } from "./ContactIdentityFields";
import { PossibleMatchWarning } from "./PossibleMatchWarning";

export interface ContactFormProps {
  mode: "create" | "edit";
  action: FormAction;
  initial?: ContactFormInitial;
  /** A new contact starts with what this form submission gives. */
  filled?: ResponseContact;
  cancelHref: string;
}

const TYPE_OPTIONS = [
  { value: "INDIVIDUAL", label: "Individual" },
  { value: "CORPORATE", label: "Corporate" },
];

// The fields that show their own message beside the input.
const SHOWN_KEYS = ["fullName", "nationality", "identificationType", "idNumber", "email", "phone"];

// Shared form for adding and editing a contact. The action redirects on success; errors show inline.
export function ContactForm({ mode, action, initial, filled, cancelHref }: ContactFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(action, null);
  const [contactType, setContactType] = useState<string>(initial?.contactType ?? filled?.contactType ?? "INDIVIDUAL");
  const dirty = useDirtyForm(formProps.ref);
  const hintId = useId();
  const errors = state && !state.ok ? state.fieldErrors : {};
  const corporate = contactType === "CORPORATE";
  const possible = readPossibleMatches(state);
  const actions = (
    <div className="acts end">
      <ButtonLink href={cancelHref}>Cancel</ButtonLink>
      <button type="submit" className="btn p" disabled={blocked}>
        {mode === "create" ? "Create contact" : "Save changes"}
      </button>
      {mode === "create" && possible.matches.length > 0 ? (
        <button type="submit" name="confirmPossibleMatch" value="yes" className="btn" disabled={blocked}>
          Create anyway
        </button>
      ) : null}
    </div>
  );
  return (
    <form {...formProps}>
      <UnsavedChangesGuard dirty={dirty} />
      <FormSummary state={state} shownKeys={SHOWN_KEYS} />
      {mode === "create" ? <PossibleMatchWarning matches={possible.matches} /> : null}
      {mode === "create" && possible.warned ? (
        <>
          <input type="hidden" name="warnedName" value={possible.warned.fullName} />
          <input type="hidden" name="warnedEmail" value={possible.warned.email} />
          <input type="hidden" name="warnedPhone" value={possible.warned.phone} />
        </>
      ) : null}
      {initial ? <input type="hidden" name="contactId" value={initial.contactId} /> : null}
      {filled ? <input type="hidden" name="responseId" value={filled.responseId} /> : null}
      <input type="hidden" name="contactType" value={contactType} />
      <StatRow min={340}>
        <Card title="Contact type" className="contact-type-card">
          <ChipGroup options={TYPE_OPTIONS} value={contactType} onChange={setContactType} label="Contact type" describedBy={hintId} />
          <p id={hintId} className="mut contact-type-hint">
            {corporate
              ? "A company or organisation, such as a corporate shareholder."
              : "A person, such as a director or shareholder."}{" "}
            {mode === "edit" ? "Changing the type resets nationality and ID type and clears the saved ID number (and the company name when switching to an individual); type a new one if you have it." : "The other fields follow your choice."}
          </p>
        </Card>
        <Card title={corporate ? "Organisation" : "Personal information"}>
          <ContactIdentityFields contactType={contactType} initial={initial} filled={filled} errors={errors} />
        </Card>
        <Card title="Contact details">
          <ContactContactFields
            errors={errors}
            initialEmail={initial?.email ?? filled?.email}
            initialPhone={initial?.phone ?? filled?.phone}
            emailDetailId={initial?.emailDetailId}
            phoneDetailId={initial?.phoneDetailId}
            initialPurposes={initial?.purposes}
            editing={mode === "edit"}
          />
          {actions}
        </Card>
      </StatRow>
    </form>
  );
}

"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState, useEffect } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import type { LinkContactResult } from "../actions/link-contact-action";
import { linkContactAction } from "../actions/link-contact-action";
import { formErrors } from "./form-errors";
import { FieldErrorText } from "./FieldErrorText";
import { FormMessage } from "./FormMessage";
import { formErrorText } from "./form-error-text";
import { humanizeEnum } from "@/lib/labels/humanize-enum";

export interface LinkContactFormProps {
  companyId: string;
  onDone: () => void;
}

// Search and link share one form. The Search button skips validation, so the other fields can stay empty.
export function LinkContactForm({ companyId, onDone }: LinkContactFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(linkContactAction, null);
  const result = state as LinkContactResult | null;
  useSavedToast(result?.ok && result.linked ? result : null, "Contact linked");
  useEffect(() => {
    if (result?.ok && result.linked) onDone();
  }, [result, onDone]);
  const errors = formErrors(state);
  const hits = result && result.ok ? result.hits : [];
  return (
    <form action={formAction} className="co-form">
      <input type="hidden" name="companyId" value={companyId} />
      <Field label="Search contacts">
        <TextInput name="search" placeholder="Name, email or phone" autoComplete="off" />
      </Field>
      <div className="acts end">
        <Button type="submit" name="intent" value="search" formNoValidate disabled={pending}>
          Search
        </Button>
      </div>
      {result && result.ok && result.searchTerm !== "" && hits.length === 0 ? (
        <p className="foot-note">No contacts match that search.</p>
      ) : null}
      {hits.length > 0 ? (
        <div className="list" role="radiogroup" aria-label="Matching contacts">
          {hits.map((hit) => (
            <label key={hit.id} className="co-radio">
              <input type="radio" name="contactId" value={hit.id} required />
              <span>
                <b>{hit.fullName}</b>
                <span>{humanizeEnum(hit.contactType)}</span>
              </span>
            </label>
          ))}
        </div>
      ) : null}
      <FieldErrorText errors={errors.contactId} />
      <Field label="Role at the company">
        <TextInput name="relationship" required maxLength={60} placeholder="Director, Secretary, Accountant" />
      </Field>
      <FieldErrorText errors={errors.relationship} />
      <label className="tgl">
        <input type="checkbox" name="isPrimary" />
        Primary contact
      </label>
      <label className="tgl">
        <input type="checkbox" name="isPoc" />
        Point of contact for the firm
      </label>
      <FormMessage message={formErrorText(state, ["contactId", "relationship"])} />
      <div className="acts end dlg-foot">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" name="intent" value="link" variant="primary" disabled={pending}>
          Link contact
        </Button>
      </div>
    </form>
  );
}

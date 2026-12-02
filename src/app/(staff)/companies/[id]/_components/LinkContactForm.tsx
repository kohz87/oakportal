"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { startTransition, useActionState, useEffect, useState, type FormEvent } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import type { LinkContactResult } from "../actions/link-contact-action";
import { linkContactAction } from "../actions/link-contact-action";
import { formErrors } from "./form-errors";
import { FieldErrorText } from "./FieldErrorText";
import { FormMessage } from "./FormMessage";
import { formErrorText } from "./form-error-text";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { RoleSelectField } from "../../../_shared/RoleSelectField";

export interface LinkContactFormProps {
  companyId: string;
  /** The person may read contacts: the first ones are listed as soon as the dialog opens. Without it nothing is asked of the server until they search. */
  canReadContacts?: boolean;
  onDone: () => void;
}

// Search and link share one form. The Search button skips validation, so the other fields can stay empty.
export function LinkContactForm({ companyId, canReadContacts = false, onDone }: LinkContactFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(linkContactAction, null);
  const result = state as LinkContactResult | null;
  // Link with nothing chosen is refused here, before anything is sent: sending it would reset the form and lose the search and its results.
  const [missing, setMissing] = useState<{ contactId?: string[]; relationship?: string[] }>({});
  const checkBeforeLink = (event: FormEvent<HTMLFormElement>) => {
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    if (submitter?.getAttribute("value") === "search") {
      // Search is sent without the form submit, so React does not reset the form afterwards (the chosen role and the typed search stay).
      event.preventDefault();
      const form = event.currentTarget;
      startTransition(() => formAction(new FormData(form, submitter)));
      return;
    }
    const data = new FormData(event.currentTarget);
    const found: { contactId?: string[]; relationship?: string[] } = {};
    if (!data.get("contactId")) found.contactId = ["Choose a contact."];
    if (String(data.get("relationship") ?? "").trim() === "") found.relationship = ["Choose a role."];
    if (found.contactId || found.relationship) {
      event.preventDefault();
      setMissing(found);
      return;
    }
    setMissing({});
  };
  useSavedToast(result?.ok && result.linked ? result : null, "Contact linked");
  useEffect(() => {
    if (result?.ok && result.linked) onDone();
  }, [result, onDone]);
  // The first contacts are listed as soon as the dialog opens, so there is something to pick before anything is typed.
  useEffect(() => {
    if (!canReadContacts) return;
    const first = new FormData();
    first.set("companyId", companyId);
    first.set("intent", "search");
    first.set("search", "");
    startTransition(() => formAction(first));
  }, [companyId, canReadContacts, formAction]);
  const errors = formErrors(state);
  const hits = result && result.ok ? result.hits : [];
  return (
    <form action={formAction} className="co-form" noValidate onSubmit={checkBeforeLink} onChange={() => (missing.contactId || missing.relationship) && setMissing({})}>
      <input type="hidden" name="companyId" value={companyId} />
      <Field label="Search contacts">
        <TextInput name="search" placeholder="Name, email or phone" autoComplete="off" />
      </Field>
      <div className="acts end">
        <Button type="submit" name="intent" value="search" formNoValidate disabled={pending}>
          Search
        </Button>
      </div>
      {pending && !result ? <p className="foot-note" role="status">Loading contacts…</p> : null}
      {result && result.ok && !result.linked && hits.length === 0 ? (
        <p className="foot-note">{result.searchTerm !== "" ? "No contacts match that search." : "No contacts yet."}</p>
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
      <FieldErrorText name="contactId" errors={missing.contactId ?? errors.contactId} />
      <RoleSelectField errors={missing.relationship ?? errors.relationship} />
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

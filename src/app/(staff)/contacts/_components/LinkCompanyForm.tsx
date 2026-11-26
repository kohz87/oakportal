"use client";

import { useActionState, useEffect } from "react";
import { Button, SelectInput, TextInput } from "@/components/ui";
import type { ActionState } from "../../_shared/action-result";
import { linkContactAction } from "../actions/link-contact-action";

export interface LinkCompanyFormProps {
  contactId: string;
  companies: readonly { value: string; label: string }[];
  onDone: () => void;
}

export function LinkCompanyForm({ contactId, companies, onDone }: LinkCompanyFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(linkContactAction, null);

  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);

  const message = state && !state.ok ? (Object.values(state.fieldErrors).flat()[0] ?? state.error) : null;
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="contactId" value={contactId} />
      <SelectInput name="companyId" aria-label="Company" options={companies} />
      <TextInput name="relationship" aria-label="Role" placeholder="Role, e.g. Director or Shareholder" required maxLength={60} />
      <label className="contact-check">
        <input type="checkbox" name="isPrimary" /> Primary
      </label>
      <label className="contact-check">
        <input type="checkbox" name="isPoc" /> Point of contact
      </label>
      {message ? <p className="contact-error" role="alert">{message}</p> : null}
      <div className="contact-inline contact-actions-end">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>
          Link company
        </Button>
      </div>
    </form>
  );
}

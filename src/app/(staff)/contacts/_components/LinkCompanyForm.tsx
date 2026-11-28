"use client";

import { formSummaryText } from "@/app/(staff)/_shared/form-summary-text";
import { useActionState, useEffect } from "react";
import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Button, TextInput } from "@/components/ui";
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

  const message = formSummaryText(state, []) || null;
  return (
    <form action={formAction} className="co-form">
      <input type="hidden" name="contactId" value={contactId} />
      <CompanyPicker name="companyId" aria-label="Company" options={companies} required />
      <TextInput name="relationship" aria-label="Role" placeholder="Role, e.g. Director or Shareholder" required maxLength={60} />
      <label className="tgl">
        <input type="checkbox" name="isPrimary" /> Primary
      </label>
      <label className="tgl">
        <input type="checkbox" name="isPoc" /> Point of contact
      </label>
      {message ? <p className="form-error" role="alert">{message}</p> : null}
      <div className="acts end">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>
          Link company
        </Button>
      </div>
    </form>
  );
}

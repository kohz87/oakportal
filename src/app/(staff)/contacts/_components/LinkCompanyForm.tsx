"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { formSummaryText } from "@/app/(staff)/_shared/form-summary-text";
import { useActionState, useEffect } from "react";
import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Button, Field, TextInput } from "@/components/ui";
import type { ActionState } from "../../_shared/action-result";
import { linkContactAction } from "../actions/link-contact-action";

export interface LinkCompanyFormProps {
  contactId: string;
  companies: readonly { value: string; label: string }[];
  onDone: () => void;
}

export function LinkCompanyForm({ contactId, companies, onDone }: LinkCompanyFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(linkContactAction, null);
  useSavedToast(state, "Company linked");

  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);

  const message = formSummaryText(state, []) || null;
  return (
    <form action={formAction} className="co-form">
      <input type="hidden" name="contactId" value={contactId} />
      <Field label="Company">
        <CompanyPicker name="companyId" options={companies} required />
      </Field>
      <Field label="Role">
        <TextInput name="relationship" placeholder="For example Director or Shareholder" required maxLength={60} />
      </Field>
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

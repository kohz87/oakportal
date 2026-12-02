"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { formSummaryText } from "@/app/(staff)/_shared/form-summary-text";
import { useEffect } from "react";
import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Button, Field } from "@/components/ui";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { RoleSelectField } from "../../_shared/RoleSelectField";
import type { ActionState } from "../../_shared/action-result";
import { linkContactAction } from "../actions/link-contact-action";

export interface LinkCompanyFormProps {
  contactId: string;
  companies: readonly { value: string; label: string }[];
  onDone: () => void;
}

export function LinkCompanyForm({ contactId, companies, onDone }: LinkCompanyFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(linkContactAction, null);
  useSavedToast(state, "Company linked");

  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);

  const errors = state && !state.ok ? state.fieldErrors : {};
  const message = formSummaryText(state, ["companyId", "relationship"]) || null;
  return (
    <form {...formProps} className="co-form">
      <input type="hidden" name="contactId" value={contactId} />
      <Field label="Company">
        <CompanyPicker name="companyId" options={companies} required />
        <FieldMessages name="companyId" messages={errors.companyId} />
      </Field>
      <RoleSelectField errors={errors.relationship} />
      <label className="tgl">
        <input type="checkbox" name="isPrimary" /> Primary
      </label>
      <label className="tgl">
        <input type="checkbox" name="isPoc" /> Point of contact
      </label>
      {message ? <p className="form-error" role="alert">{message}</p> : null}
      <div className="acts end">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          Link company
        </Button>
      </div>
    </form>
  );
}

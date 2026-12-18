"use client";

import { useEffect, useState } from "react";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { formSummaryText } from "@/app/(staff)/_shared/form-summary-text";
import type { ActionState } from "@/app/(staff)/_shared/action-result";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { Button, CountedTextInput, DateInput, Field } from "@/components/ui";
import { renameCompanyAction } from "../[id]/actions/rename-company-action";

export interface CompanyRenameFormProps {
  companyId: string;
  currentName: string;
  onRenamed: (newName: string) => void;
  onCancel: () => void;
}

// The new name and the day it took effect. The old name is kept under Former names.
export function CompanyRenameForm({ companyId, currentName, onRenamed, onCancel }: CompanyRenameFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(renameCompanyAction, null);
  const [newName, setNewName] = useState("");
  useSavedToast(state, "Company name changed");
  useEffect(() => {
    if (state?.ok) onRenamed(newName);
    // Only a finished save hands the name back; the typed name is held in state, so the form reset does not lose it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="svc-form">
      <input type="hidden" name="companyId" value={companyId} />
      <p className="foot-note">Current name: {currentName}</p>
      <Field label="New name">
        <CountedTextInput name="newName" limit={200} required value={newName} onChange={(event) => setNewName(event.target.value)} />
        <FieldMessages name="newName" messages={errors.newName} />
      </Field>
      <Field label="Effective date">
        <DateInput name="effectiveDate" required />
        <FieldMessages name="effectiveDate" messages={errors.effectiveDate} />
      </Field>
      <p className="foot-note">The old name is kept under Former names. Other changes on this page are kept.</p>
      <p className="form-error" role="alert">{formSummaryText(state, ["newName", "effectiveDate"])}</p>
      <div className="acts">
        <Button type="button" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          Change name
        </Button>
      </div>
    </form>
  );
}

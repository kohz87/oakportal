"use client";

import { useState } from "react";
import { FormSummary } from "@/app/(staff)/_shared/FormSummary";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { Button, ButtonLink, UnsavedChangesGuard, useDirtyForm } from "@/components/ui";
import { type CompanyActionState, INITIAL_COMPANY_ACTION_STATE } from "../_lib/company-action-state";
import type { CompanyEditDefaults } from "../_lib/company-types";
import { companyEditShownKeys } from "../_lib/company-edit-shown-keys";
import { CompanyEditAddressCard } from "./CompanyEditAddressCard";
import { CompanyEditComplianceCard } from "./CompanyEditComplianceCard";
import { CompanyEditIdentityCard } from "./CompanyEditIdentityCard";
import { CompanyRenameDialog } from "./CompanyRenameDialog";

export interface CompanyEditFormProps {
  action: (state: CompanyActionState, formData: FormData) => Promise<CompanyActionState>;
  defaults: CompanyEditDefaults;
  companyId: string;
  cancelHref: string;
}

// The company edit page: three cards on a grid, one footer with Cancel and Save changes. Owner and paid-up capital are not
// on this page, so saving never changes them. The name changes through its own dialog (outside this form, so its submit
// never sends this form); after a rename the name box shows the new name, so a later save cannot post the old one back.
export function CompanyEditForm({ action, defaults, companyId, cancelHref }: CompanyEditFormProps) {
  const { state, blocked, formProps } = useKeptForm(action, INITIAL_COMPANY_ACTION_STATE);
  const dirty = useDirtyForm(formProps.ref);
  const values: CompanyEditDefaults = state.values ? { ...defaults, ...state.values } : defaults;
  const [name, setName] = useState(values.name);
  const [renameOpen, setRenameOpen] = useState(false);
  return (
    <>
      <form {...formProps} className="co-edit-grid">
        <UnsavedChangesGuard dirty={dirty} />
        <FormSummary state={state} shownKeys={companyEditShownKeys(state.fieldErrors)} />
        <input type="hidden" name="companyId" value={companyId} />
        <input type="hidden" name="firstFyeYearOriginal" value={defaults.firstFyeYearOriginal} />
        <CompanyEditIdentityCard
          values={values}
          errors={state.fieldErrors}
          name={name}
          onNameChange={setName}
          onNewName={() => setRenameOpen(true)}
        />
        <CompanyEditComplianceCard values={values} errors={state.fieldErrors} originalFye={defaults.fye} />
        <CompanyEditAddressCard values={values} errors={state.fieldErrors} />
        <div className="acts end co-full co-edit-actions">
          <ButtonLink href={cancelHref}>Cancel</ButtonLink>
          <Button type="submit" variant="primary" disabled={blocked}>
            Save changes
          </Button>
        </div>
      </form>
      <CompanyRenameDialog
        open={renameOpen}
        onClose={() => setRenameOpen(false)}
        companyId={companyId}
        currentName={defaults.name}
        onRenamed={(newName) => {
          setName(newName);
          setRenameOpen(false);
        }}
      />
    </>
  );
}

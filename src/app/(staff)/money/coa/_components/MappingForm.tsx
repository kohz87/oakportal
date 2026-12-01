"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState, useEffect } from "react";
import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { FormError } from "@/app/(staff)/_shared/FormError";
import type { ActionResult, ActionState } from "@/app/(staff)/_shared/action-result";
import { Button, Field, SelectInput, TextInput, type SelectOption } from "@/components/ui";
import type { CompanyOption } from "@/server/coa/list-company-options";
import type { MappingDto } from "@/server/coa/to-mapping-dto";
import type { AccountDto } from "@/server/coa/to-account-dto";

export interface MappingFormProps {
  action: (state: ActionState, formData: FormData) => Promise<ActionResult>;
  /** Set when editing: the account, company and system are fixed and not submitted. */
  mapping?: MappingDto;
  accounts: readonly AccountDto[];
  companies: readonly CompanyOption[];
  onDone: () => void;
  onCancel: () => void;
}

const PROVIDER_OPTIONS: SelectOption[] = [
  { value: "XERO", label: "Xero" },
  { value: "QUICKBOOKS", label: "QuickBooks" },
  { value: "MYOB", label: "MYOB" },
  { value: "SAGE", label: "Sage" },
];

// Add or edit one account-to-accounting-system mapping.
export function MappingForm({ action, mapping, accounts, companies, onDone, onCancel }: MappingFormProps) {
  const [state, formAction, pending] = useActionState(action, null);
  useSavedToast(state, "Mapping saved");
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const accountOptions: SelectOption[] = accounts
    .filter((row) => !row.isHeader)
    .map((row) => ({ value: row.id, label: row.code + " " + row.name }));
  const companyOptions: SelectOption[] = companies.map((company) => ({ value: company.id, label: company.name }));
  return (
    <form action={formAction} className="stack">
      {mapping ? <input type="hidden" name="mappingId" value={mapping.id} /> : null}
      {mapping ? null : (
        <>
          <Field label="Account">
            <SelectInput name="accountId" options={accountOptions} />
          </Field>
          <Field label="Company">
            <CompanyPicker name="companyId" options={companyOptions} required />
          </Field>
          <Field label="Accounting system">
            <SelectInput name="provider" options={PROVIDER_OPTIONS} />
          </Field>
        </>
      )}
      <Field label="External code">
        <TextInput name="externalCode" maxLength={200} defaultValue={mapping?.externalCode ?? ""} />
      </Field>
      <Field label="External name">
        <TextInput name="externalName" maxLength={200} defaultValue={mapping?.externalName ?? ""} />
      </Field>
      <FormError state={state} />
      <div className="acts end">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>
          {mapping ? "Save mapping" : "Add mapping"}
        </Button>
      </div>
    </form>
  );
}

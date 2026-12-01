"use client";

import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { FormSummary } from "@/app/(staff)/_shared/FormSummary";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useEffect } from "react";
import type { ActionResult, ActionState } from "@/app/(staff)/_shared/action-result";
import { Button, Field, SelectInput, TextInput, type SelectOption } from "@/components/ui";
import type { CompanyOption } from "@/server/coa/list-company-options";
import type { MappingDto } from "@/server/coa/to-mapping-dto";
import type { AccountDto } from "@/server/coa/to-account-dto";
import { accountPickerLabel } from "../_lib/account-picker-label";
import { AccountPicker } from "./AccountPicker";

const SHOWN_KEYS = ["accountId", "companyId", "provider", "externalCode", "externalName"];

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

// Add or edit one account-to-accounting-system mapping. The account is found by typing; the code in the accounting system is required.
export function MappingForm({ action, mapping, accounts, companies, onDone, onCancel }: MappingFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(action, null, "Mapping saved");
  const errors = state && !state.ok ? state.fieldErrors : {};
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const companyNames = new Map(companies.map((company) => [company.id, company.name]));
  const accountOptions = accounts.filter((row) => !row.isHeader).map((row) => ({ value: row.id, label: accountPickerLabel(row, companyNames) }));
  const companyOptions: SelectOption[] = companies.map((company) => ({ value: company.id, label: company.name }));
  return (
    <form {...formProps} className="stack">
      <FormSummary state={state} shownKeys={SHOWN_KEYS} />
      {mapping ? <input type="hidden" name="mappingId" value={mapping.id} /> : null}
      {mapping ? null : (
        <>
          <Field label="Account">
            <AccountPicker name="accountId" options={accountOptions} required invalid={Boolean(errors.accountId)} />
            <FieldMessages name="accountId" messages={errors.accountId} />
          </Field>
          <Field label="Company">
            <CompanyPicker name="companyId" options={companyOptions} required />
            <FieldMessages name="companyId" messages={errors.companyId} />
          </Field>
          <Field label="Accounting system">
            <SelectInput name="provider" options={PROVIDER_OPTIONS} />
            <FieldMessages name="provider" messages={errors.provider} />
          </Field>
        </>
      )}
      <Field label="Code in the accounting system">
        <TextInput name="externalCode" maxLength={200} required defaultValue={mapping?.externalCode ?? ""} aria-invalid={errors.externalCode ? true : undefined} />
        <FieldMessages name="externalCode" messages={errors.externalCode} />
      </Field>
      <Field label="Name in the accounting system (optional)">
        <TextInput name="externalName" maxLength={200} defaultValue={mapping?.externalName ?? ""} />
        <FieldMessages name="externalName" messages={errors.externalName} />
      </Field>
      <div className="acts end">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          {mapping ? "Save mapping" : "Add mapping"}
        </Button>
      </div>
    </form>
  );
}

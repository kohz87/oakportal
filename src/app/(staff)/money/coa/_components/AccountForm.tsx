"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { FormError } from "@/app/(staff)/_shared/FormError";
import type { ActionResult, ActionState } from "@/app/(staff)/_shared/action-result";
import { Button, ConfirmDialog, Field, SelectInput, TextArea, TextInput, type SelectOption } from "@/components/ui";
import type { AccountType } from "@/generated/prisma/client";
import { accountTypeLabel } from "@/server/coa/account-type-label";
import { ACCOUNT_TYPE_ORDER } from "@/server/coa/account-type-order";
import type { AccountDto } from "@/server/coa/to-account-dto";
import type { CompanyOption } from "@/server/coa/list-company-options";

export interface AccountFormProps {
  action: (state: ActionState, formData: FormData) => Promise<ActionResult>;
  /** Set when editing. A system account keeps its code, type and parent, so those fields are not submitted. */
  account?: AccountDto;
  /** Every account the parent can be chosen from. The account being edited is left out here. */
  accounts: readonly AccountDto[];
  companies: readonly CompanyOption[];
  onDone: () => void;
  onCancel: () => void;
}

const TYPE_OPTIONS: SelectOption[] = ACCOUNT_TYPE_ORDER.map((type: AccountType) => ({ value: type, label: accountTypeLabel(type) }));
const YES_NO: SelectOption[] = [
  { value: "no", label: "No" },
  { value: "yes", label: "Yes" },
];
const STATUS_OPTIONS: SelectOption[] = [
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
];

// Add or edit one account. The parent list follows the chosen type, since a sub-account must share its parent's type.
// Saving a system account asks first, because the rest of the system relies on it.
export function AccountForm({ action, account, accounts, companies, onDone, onCancel }: AccountFormProps) {
  const [state, formAction, pending] = useActionState(action, null);
  const [type, setType] = useState<AccountType>(account?.accountType ?? "ASSET");
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const locked = account?.isSystem ?? false;
  const formRef = useRef<HTMLFormElement>(null);
  const [asking, setAsking] = useState(false);
  // Set when the person confirmed in the dialog, so the submit that follows goes through.
  const confirmedRef = useRef(false);
  const bad = (key: string) => (state && !state.ok && state.fieldErrors[key] ? true : undefined);
  const parentOptions: SelectOption[] = useMemo(
    () => [
      { value: "", label: "No parent (top level)" },
      ...accounts
        .filter((row) => row.accountType === type && row.id !== account?.id)
        .map((row) => ({ value: row.id, label: row.code + " " + row.name })),
    ],
    [accounts, type, account?.id],
  );
  const companyOptions: SelectOption[] = companies.map((company) => ({ value: company.id, label: company.name }));
  return (
    <>
    <form
      ref={formRef}
      action={formAction}
      className="stack"
      onSubmit={(event) => {
        // Enter in a field submits the form too, so a system account is confirmed here, not only on the button.
        if (locked && !confirmedRef.current) {
          event.preventDefault();
          setAsking(true);
          return;
        }
        confirmedRef.current = false;
      }}
    >
      {account ? <input type="hidden" name="accountId" value={account.id} /> : null}
      <Field label="Code">
        <TextInput name="code" defaultValue={account?.code ?? ""} maxLength={20} required disabled={locked} aria-invalid={bad("code")} />
      </Field>
      <Field label="Name">
        <TextInput name="name" defaultValue={account?.name ?? ""} maxLength={200} required aria-invalid={bad("name")} />
      </Field>
      <Field label="Type">
        <SelectInput
          name="accountType"
          options={TYPE_OPTIONS}
          value={type}
          onChange={(event) => setType(event.target.value as AccountType)}
          disabled={locked}
          aria-invalid={bad("accountType")}
        />
      </Field>
      <Field label="Parent">
        <SelectInput name="parentId" options={parentOptions} defaultValue={account?.parentId ?? ""} disabled={locked} />
      </Field>
      {account ? null : (
        <Field label="Applies to">
          <CompanyPicker name="companyId" options={companyOptions} emptyLabel="All companies (workspace account)" />
        </Field>
      )}
      <Field label="Description (optional)">
        <TextArea name="description" rows={2} maxLength={500} defaultValue={account?.description ?? ""} />
      </Field>
      <Field label="Heading only (no postings)">
        <SelectInput name="isHeader" options={YES_NO} defaultValue={account?.isHeader ? "yes" : "no"} />
      </Field>
      <Field label="Tax applicable">
        <SelectInput name="isTaxApplicable" options={YES_NO} defaultValue={account?.isTaxApplicable === false ? "no" : "yes"} />
      </Field>
      <Field label="Sort order">
        <TextInput name="sortOrder" type="number" min={0} max={100000} defaultValue={account?.sortOrder ?? 0} aria-invalid={bad("sortOrder")} />
      </Field>
      {account ? (
        <Field label="Status">
          <SelectInput name="status" options={STATUS_OPTIONS} defaultValue={account.status === "ACTIVE" ? "ACTIVE" : "INACTIVE"} />
        </Field>
      ) : null}
      <FormError state={state} />
      <div className="acts end">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>
          {account ? "Save account" : "Add account"}
        </Button>
      </div>
    </form>
    <ConfirmDialog
      open={asking}
      title="Save changes to a system account?"
      confirmLabel="Save changes"
      danger
      onConfirm={() => {
        setAsking(false);
        confirmedRef.current = true;
        formRef.current?.requestSubmit();
      }}
      onCancel={() => setAsking(false)}
    >
      <p>{(account?.code ?? "") + " is a system account. The rest of the system relies on it, so a new name or status shows everywhere it is used."}</p>
    </ConfirmDialog>
    </>
  );
}

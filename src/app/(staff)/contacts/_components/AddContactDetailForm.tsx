"use client";

import { useEffect, useState } from "react";
import { CompanyPicker } from "../../_shared/CompanyPicker";
import { Button, Field, SelectInput, TextInput } from "@/components/ui";
import { addContactDetailAction } from "../actions/add-contact-detail-action";
import type { ActionState } from "../../_shared/action-result";
import { FormSummary } from "../../_shared/FormSummary";
import { useKeptForm } from "../../_shared/use-kept-form";
import { FieldErrors } from "./FieldErrors";

const DETAIL_TYPES = [
  { value: "EMAIL", label: "Email" },
  { value: "PHONE", label: "Phone" },
  { value: "WEBSITE", label: "Website" },
  { value: "OTHER", label: "Other" },
];

const SHOWN_KEYS = ["detailType", "value", "companyId", "label"];

export interface AddContactDetailFormProps {
  contactId: string;
  /** Companies an email or phone can be kept for, linked ones first; null without companies read. */
  companyOptions?: readonly { value: string; label: string }[] | null;
  onDone: () => void;
}

// Adds an email, phone or web address to a contact. An email or phone can be general or for one company. A wrong value says so under the
// value, and nothing typed is lost.
export function AddContactDetailForm({ contactId, companyOptions = null, onDone }: AddContactDetailFormProps) {
  const [type, setType] = useState("EMAIL");
  const { state, blocked, formProps } = useKeptForm<ActionState>(addContactDetailAction, null, "Detail added");
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="co-form">
      <FormSummary state={state} shownKeys={SHOWN_KEYS} />
      <input type="hidden" name="contactId" value={contactId} />
      <Field label="Detail type">
        <SelectInput name="detailType" options={DETAIL_TYPES} value={type} onChange={(event) => setType(event.currentTarget.value)} />
        <FieldErrors name="detailType" messages={errors.detailType} />
      </Field>
      <Field label="Email, phone or web address">
        <TextInput name="value" placeholder="Email, phone or web address" required maxLength={200} />
        <FieldErrors name="value" messages={errors.value} />
      </Field>
      {companyOptions && (type === "EMAIL" || type === "PHONE") ? (
        <Field label="For">
          <CompanyPicker name="companyId" options={companyOptions} emptyLabel="General" />
          <FieldErrors name="companyId" messages={errors.companyId} />
        </Field>
      ) : null}
      <Field label="Purpose (optional)">
        <TextInput name="label" placeholder="Purpose, e.g. Work" maxLength={60} />
        <FieldErrors name="label" messages={errors.label} />
      </Field>
      <div className="acts end">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          Add detail
        </Button>
      </div>
    </form>
  );
}

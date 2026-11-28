"use client";

import { useActionState, useEffect } from "react";
import { Button, Field, SelectInput, TextArea, TextInput, type SelectOption } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { addShareholderAction } from "../actions/add-shareholder-action";
import { formErrorText } from "./form-error-text";
import { formErrors } from "./form-errors";
import { FieldErrorText } from "./FieldErrorText";
import { FormMessage } from "./FormMessage";
import { CONTACT_TYPE_VALUES, ID_TYPE_VALUES } from "./option-lists";
import { toOptions } from "./to-options";
import { withBlankOption } from "./with-blank-option";

export interface AddShareholderFormProps {
  companyId: string;
  contacts: SelectOption[];
  onDone: () => void;
}

export function AddShareholderForm({ companyId, contacts, onDone }: AddShareholderFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(addShareholderAction, null);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = formErrors(state);
  return (
    <form action={formAction} className="co-form">
      <input type="hidden" name="companyId" value={companyId} />
      <Field label="Name">
        <TextInput name="name" required autoComplete="off" />
      </Field>
      <FieldErrorText errors={errors.name} />
      <div className="co-row2">
        <Field label="Holder type">
          <SelectInput name="shareholderType" options={toOptions(CONTACT_TYPE_VALUES)} defaultValue="INDIVIDUAL" />
        </Field>
        <Field label="Linked contact">
          <SelectInput name="contactId" options={withBlankOption(contacts, "Not linked")} defaultValue="" />
        </Field>
      </div>
      <div className="co-row2">
        <Field label="Shares held">
          <TextInput name="numberOfShares" inputMode="numeric" required />
        </Field>
        <Field label="Percentage held">
          <TextInput name="percentageHeld" inputMode="decimal" placeholder="For example 25.50" />
        </Field>
      </div>
      <p className="foot-note">Shares are a whole number with no commas.</p>
      <FieldErrorText errors={errors.numberOfShares} />
      <FieldErrorText errors={errors.percentageHeld} />
      <Field label="Share class">
        <TextInput name="shareClass" placeholder="Ordinary" maxLength={40} />
      </Field>
      <Field label="Allotment date">
        <TextInput name="allotmentDate" type="date" />
      </Field>
      <div className="co-row2">
        <Field label="ID type">
          <SelectInput
            name="identificationType"
            options={withBlankOption(toOptions(ID_TYPE_VALUES), "Not recorded")}
            defaultValue=""
          />
        </Field>
        <Field label="ID number">
          <TextInput name="idNumber" autoComplete="off" />
        </Field>
      </div>
      <p className="foot-note">The ID number is stored encrypted. Only its last four digits show afterwards.</p>
      <FieldErrorText errors={errors.idNumber} />
      <Field label="Nationality">
        <TextInput name="nationality" maxLength={200} />
      </Field>
      <Field label="Address">
        <TextArea name="address" rows={2} maxLength={2000} />
      </Field>
      <label className="tgl">
        <input type="checkbox" name="isNominee" />
        Holds as a nominee
      </label>
      <FormMessage message={formErrorText(state, ["name", "numberOfShares", "percentageHeld", "idNumber"])} />
      <div className="acts end dlg-foot">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>
          Add shareholder
        </Button>
      </div>
    </form>
  );
}

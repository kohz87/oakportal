"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useEffect } from "react";
import { Button, DateInput, Field, SelectInput, type SelectOption, TextArea, TextInput } from "@/components/ui";
import { CountrySelect } from "../../../_shared/CountrySelect";
import type { ActionState } from "../../../_shared/action-result";
import { useRevealNewRow } from "../../../_shared/use-reveal-new-row";
import { addOfficerAction } from "../actions/add-officer-action";
import { formErrorText } from "./form-error-text";
import { formErrors } from "./form-errors";
import { FieldErrorText } from "./FieldErrorText";
import { FormMessage } from "./FormMessage";
import { ID_TYPE_VALUES, OFFICER_ROLE_VALUES } from "./option-lists";
import { toOptions } from "./to-options";
import { withBlankOption } from "./with-blank-option";

export interface AddOfficerFormProps {
  companyId: string;
  contacts: SelectOption[];
  onDone: () => void;
}

export function AddOfficerForm({ companyId, contacts, onDone }: AddOfficerFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(addOfficerAction, null);
  useSavedToast(state, "Officer added");
  useRevealNewRow(state);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = formErrors(state);
  return (
    <form {...formProps} className="co-form">
      <input type="hidden" name="companyId" value={companyId} />
      <Field label="Name">
        <TextInput name="name" required autoComplete="off" aria-invalid={errors.name ? true : undefined} />
        <FieldErrorText name="name" errors={errors.name} />
      </Field>
      <Field label="Role">
        <SelectInput name="role" options={toOptions(OFFICER_ROLE_VALUES)} defaultValue="DIRECTOR" aria-invalid={errors.role ? true : undefined} />
        <FieldErrorText name="role" errors={errors.role} />
      </Field>
      <Field label="Appointed on">
        <DateInput name="appointmentDate" aria-invalid={errors.appointmentDate ? true : undefined} />
        <FieldErrorText name="appointmentDate" errors={errors.appointmentDate} />
      </Field>
      <Field label="Linked contact">
        <SelectInput name="contactId" options={withBlankOption(contacts, "Not linked")} defaultValue="" />
      </Field>
      <Field label="ID type">
        <SelectInput
          name="identificationType"
          options={withBlankOption(toOptions(ID_TYPE_VALUES), "Not recorded")}
          defaultValue=""
        />
      </Field>
      <Field label="ID number">
        <TextInput name="idNumber" autoComplete="off" aria-invalid={errors.idNumber ? true : undefined} />
      </Field>
      <p className="foot-note">The ID number is stored encrypted. Only its last four digits show afterwards.</p>
      <FieldErrorText name="idNumber" errors={errors.idNumber} />
      <Field label="Nationality">
        <CountrySelect name="nationality" />
      </Field>
      <Field label="Address">
        <TextArea name="address" rows={2} maxLength={2000} />
      </Field>
      <FormMessage message={formErrorText(state, ["name", "role", "appointmentDate", "idNumber"])} />
      <div className="acts end dlg-foot">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          Add officer
        </Button>
      </div>
    </form>
  );
}

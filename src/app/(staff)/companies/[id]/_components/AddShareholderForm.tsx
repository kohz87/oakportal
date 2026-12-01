"use client";

import { useEffect } from "react";
import { Button, DateInput, Field, SelectInput, type SelectOption, TextArea, TextInput, useToast } from "@/components/ui";
import { CountrySelect } from "../../../_shared/CountrySelect";
import type { ActionState } from "../../../_shared/action-result";
import { FormSummary } from "../../../_shared/FormSummary";
import { useKeptForm } from "../../../_shared/use-kept-form";
import { useRevealNewRow } from "../../../_shared/use-reveal-new-row";
import { addShareholderAction } from "../actions/add-shareholder-action";
import { formErrors } from "./form-errors";
import { FieldErrorText } from "./FieldErrorText";
import { ShareholderPercentField } from "./ShareholderPercentField";
import { CONTACT_TYPE_VALUES, ID_TYPE_VALUES } from "./option-lists";
import { toOptions } from "./to-options";
import { withBlankOption } from "./with-blank-option";

export interface AddShareholderFormProps {
  companyId: string;
  contacts: SelectOption[];
  // What the current shareholders already hold in total, as a percentage.
  currentTotal: string;
  onDone: () => void;
}

const SHOWN_KEYS = ["name", "numberOfShares", "percentageHeld", "idNumber", "shareholderType", "contactId", "shareClass", "allotmentDate", "identificationType"];

// Adds a shareholding. A failed save keeps everything typed, shows each message under its own field and a summary at the top.
export function AddShareholderForm({ companyId, contacts, currentTotal, onDone }: AddShareholderFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(addShareholderAction, null);
  const { toast } = useToast();
  useRevealNewRow(state);
  useEffect(() => {
    if (!state?.ok) return;
    toast("Shareholder added");
    onDone();
  }, [state, onDone, toast]);
  const errors = formErrors(state);
  return (
    <form {...formProps} className="co-form">
      <FormSummary state={state} shownKeys={SHOWN_KEYS} />
      <input type="hidden" name="companyId" value={companyId} />
      <Field label="Name">
        <TextInput name="name" required autoComplete="off" />
        <FieldErrorText name="name" errors={errors.name} />
      </Field>
      <div className="co-row2">
        <Field label="Holder type">
          <SelectInput name="shareholderType" options={toOptions(CONTACT_TYPE_VALUES)} defaultValue="INDIVIDUAL" />
          <FieldErrorText name="shareholderType" errors={errors.shareholderType} />
        </Field>
        <Field label="Linked contact">
          <SelectInput name="contactId" options={withBlankOption(contacts, "Not linked")} defaultValue="" />
          <FieldErrorText name="contactId" errors={errors.contactId} />
        </Field>
      </div>
      <div className="co-row2">
        <Field label="Shares held">
          <TextInput name="numberOfShares" inputMode="numeric" required />
          <FieldErrorText name="numberOfShares" errors={errors.numberOfShares} />
        </Field>
        <ShareholderPercentField otherHeld={currentTotal} errors={errors.percentageHeld} />
      </div>
      <p className="foot-note">Shares are a whole number with no commas. The percentage is from 0 to 100. Current shareholders hold {currentTotal}% so far; the total can&apos;t go over 100%.</p>
      <Field label="Share class">
        <TextInput name="shareClass" placeholder="Ordinary" maxLength={40} />
        <FieldErrorText name="shareClass" errors={errors.shareClass} />
      </Field>
      <Field label="Allotment date">
        <DateInput name="allotmentDate" />
        <FieldErrorText name="allotmentDate" errors={errors.allotmentDate} />
      </Field>
      <div className="co-row2">
        <Field label="ID type">
          <SelectInput
            name="identificationType"
            options={withBlankOption(toOptions(ID_TYPE_VALUES), "Not recorded")}
            defaultValue=""
          />
          <FieldErrorText name="identificationType" errors={errors.identificationType} />
        </Field>
        <Field label="ID number">
          <TextInput name="idNumber" autoComplete="off" />
          <FieldErrorText name="idNumber" errors={errors.idNumber} />
        </Field>
      </div>
      <p className="foot-note">The ID number is stored encrypted. Only its last four digits show afterwards.</p>
      <Field label="Nationality">
        <CountrySelect name="nationality" />
      </Field>
      <Field label="Address">
        <TextArea name="address" rows={2} maxLength={2000} />
      </Field>
      <label className="tgl">
        <input type="checkbox" name="isNominee" />
        Holds as a nominee
      </label>
      <div className="acts end dlg-foot">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          Add shareholder
        </Button>
      </div>
    </form>
  );
}

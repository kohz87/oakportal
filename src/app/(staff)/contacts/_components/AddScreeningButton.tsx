"use client";

import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { DateInput, Field, SelectInput, TextArea } from "@/components/ui";
import { addContactScreeningAction } from "../actions/add-contact-screening-action";
import { ScreeningDialogForm } from "@/app/(staff)/_shared/screening/ScreeningDialogForm";

const OUTCOMES = [{ value: "", label: "Choose one" }, { value: "CLEAR", label: "Clear" }, { value: "POSSIBLE_MATCH", label: "Possible match" }];

// "Add result": what a check of this person found, and when.
export function AddScreeningButton({ contactId, today }: { contactId: string; today: string }) {
  return (
    <ScreeningDialogForm label="Add result" saved="Screening result added" submit="Add result" action={addContactScreeningAction} shownKeys={["outcome", "checkedOn", "note"]}>
      {(errors) => (
        <>
          <input type="hidden" name="contactId" value={contactId} />
          <Field label="Result">
            <SelectInput name="outcome" defaultValue="" options={OUTCOMES} required />
            <FieldMessages name="outcome" messages={errors.outcome} />
          </Field>
          <Field label="Checked on">
            <DateInput name="checkedOn" defaultValue={today} required />
            <FieldMessages name="checkedOn" messages={errors.checkedOn} />
          </Field>
          <Field label="Note (optional)">
            <TextArea name="note" rows={3} maxLength={1000} />
            <FieldMessages name="note" messages={errors.note} />
          </Field>
        </>
      )}
    </ScreeningDialogForm>
  );
}
